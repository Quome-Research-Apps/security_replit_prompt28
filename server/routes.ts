import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { randomUUID } from "crypto";
import { z } from "zod";
import { 
  insertCourseSchema, insertLessonSchema, insertReviewSchema, 
  insertQuizQuestionSchema, insertResourceSchema, insertUserProfileSchema 
} from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  const getUserId = (req: Request): string | null => {
    const user = req.user as any;
    return user?.claims?.sub || null;
  };

  const hasAccess = async (userId: string, courseId: string): Promise<boolean> => {
    const purchase = await storage.getUserPurchase(userId, courseId);
    if (purchase) return true;

    const profile = await storage.getProfile(userId);
    if (profile?.isSubscribed && profile.subscriptionExpiresAt && new Date(profile.subscriptionExpiresAt) > new Date()) {
      return true;
    }
    return false;
  };

  // Profile routes
  app.get("/api/profile", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      let profile = await storage.getProfile(userId);
      if (!profile) {
        profile = await storage.createOrUpdateProfile({ userId, role: "student" });
      }
      res.json(profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.patch("/api/profile", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const schema = insertUserProfileSchema.partial().extend({ userId: z.string().optional() });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
      }

      const profile = await storage.createOrUpdateProfile({ ...parsed.data, userId });
      res.json(profile);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Subscription route
  app.post("/api/subscribe", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const expiresAt = new Date();
      expiresAt.setMonth(expiresAt.getMonth() + 1);

      const profile = await storage.createOrUpdateProfile({
        userId,
        isSubscribed: true,
        subscriptionExpiresAt: expiresAt,
      });

      await storage.createPurchase({
        userId,
        type: "subscription",
        amount: "29.00",
      });

      res.json(profile);
    } catch (error) {
      console.error("Error subscribing:", error);
      res.status(500).json({ message: "Failed to subscribe" });
    }
  });

  // Course routes
  app.get("/api/courses", async (req: Request, res: Response) => {
    try {
      const courses = await storage.getAllCourses();
      res.json(courses);
    } catch (error) {
      console.error("Error fetching courses:", error);
      res.status(500).json({ message: "Failed to fetch courses" });
    }
  });

  app.get("/api/courses/:id", async (req: Request, res: Response) => {
    try {
      const course = await storage.getCourseWithDetails(req.params.id);
      if (!course) {
        return res.status(404).json({ message: "Course not found" });
      }
      res.json(course);
    } catch (error) {
      console.error("Error fetching course:", error);
      res.status(500).json({ message: "Failed to fetch course" });
    }
  });

  app.post("/api/courses", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const schema = insertCourseSchema.omit({ instructorId: true });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
      }

      const course = await storage.createCourse({
        ...parsed.data,
        instructorId: userId,
      });
      res.json(course);
    } catch (error) {
      console.error("Error creating course:", error);
      res.status(500).json({ message: "Failed to create course" });
    }
  });

  app.patch("/api/courses/:id", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const course = await storage.getCourse(req.params.id);
      if (!course) return res.status(404).json({ message: "Course not found" });
      if (course.instructorId !== userId) return res.status(403).json({ message: "Forbidden" });

      const schema = insertCourseSchema.partial();
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
      }

      const updated = await storage.updateCourse(req.params.id, parsed.data);
      res.json(updated);
    } catch (error) {
      console.error("Error updating course:", error);
      res.status(500).json({ message: "Failed to update course" });
    }
  });

  // Lesson routes
  app.get("/api/courses/:id/lessons", async (req: Request, res: Response) => {
    try {
      const lessons = await storage.getCourseLessons(req.params.id);
      res.json(lessons);
    } catch (error) {
      console.error("Error fetching lessons:", error);
      res.status(500).json({ message: "Failed to fetch lessons" });
    }
  });

  app.post("/api/courses/:id/lessons", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const course = await storage.getCourse(req.params.id);
      if (!course) return res.status(404).json({ message: "Course not found" });
      if (course.instructorId !== userId) return res.status(403).json({ message: "Forbidden" });

      const schema = insertLessonSchema.omit({ courseId: true });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
      }

      const lesson = await storage.createLesson({
        ...parsed.data,
        courseId: req.params.id,
      });
      res.json(lesson);
    } catch (error) {
      console.error("Error creating lesson:", error);
      res.status(500).json({ message: "Failed to create lesson" });
    }
  });

  app.get("/api/lessons/:id", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const lesson = await storage.getLesson(req.params.id);
      if (!lesson) {
        return res.status(404).json({ message: "Lesson not found" });
      }

      // Check access: user has purchased, has subscription, or lesson is preview
      if (!lesson.isPreview) {
        const access = await hasAccess(userId, lesson.courseId);
        if (!access) {
          return res.status(403).json({ message: "Purchase required to access this lesson" });
        }
      }

      res.json(lesson);
    } catch (error) {
      console.error("Error fetching lesson:", error);
      res.status(500).json({ message: "Failed to fetch lesson" });
    }
  });

  app.get("/api/lessons/:id/quiz", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const lesson = await storage.getLesson(req.params.id);
      if (!lesson) return res.status(404).json({ message: "Lesson not found" });

      if (!lesson.isPreview) {
        const access = await hasAccess(userId, lesson.courseId);
        if (!access) {
          return res.status(403).json({ message: "Purchase required" });
        }
      }

      const questions = await storage.getLessonQuizQuestions(req.params.id);
      res.json(questions);
    } catch (error) {
      console.error("Error fetching quiz:", error);
      res.status(500).json({ message: "Failed to fetch quiz" });
    }
  });

  app.post("/api/lessons/:id/quiz", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const lesson = await storage.getLesson(req.params.id);
      if (!lesson) return res.status(404).json({ message: "Lesson not found" });

      const course = await storage.getCourse(lesson.courseId);
      if (!course || course.instructorId !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const schema = insertQuizQuestionSchema.omit({ lessonId: true });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
      }

      const question = await storage.createQuizQuestion({
        ...parsed.data,
        lessonId: req.params.id,
      });
      res.json(question);
    } catch (error) {
      console.error("Error creating quiz question:", error);
      res.status(500).json({ message: "Failed to create quiz question" });
    }
  });

  app.get("/api/lessons/:id/resources", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const lesson = await storage.getLesson(req.params.id);
      if (!lesson) return res.status(404).json({ message: "Lesson not found" });

      if (!lesson.isPreview) {
        const access = await hasAccess(userId, lesson.courseId);
        if (!access) {
          return res.status(403).json({ message: "Purchase required" });
        }
      }

      const resources = await storage.getLessonResources(req.params.id);
      res.json(resources);
    } catch (error) {
      console.error("Error fetching resources:", error);
      res.status(500).json({ message: "Failed to fetch resources" });
    }
  });

  app.post("/api/lessons/:id/resources", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const lesson = await storage.getLesson(req.params.id);
      if (!lesson) return res.status(404).json({ message: "Lesson not found" });

      const course = await storage.getCourse(lesson.courseId);
      if (!course || course.instructorId !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const schema = insertResourceSchema.omit({ lessonId: true });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
      }

      const resource = await storage.createResource({
        ...parsed.data,
        lessonId: req.params.id,
      });
      res.json(resource);
    } catch (error) {
      console.error("Error creating resource:", error);
      res.status(500).json({ message: "Failed to create resource" });
    }
  });

  app.post("/api/lessons/:id/complete", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const lesson = await storage.getLesson(req.params.id);
      if (!lesson) return res.status(404).json({ message: "Lesson not found" });

      const access = await hasAccess(userId, lesson.courseId);
      if (!access && !lesson.isPreview) {
        return res.status(403).json({ message: "Purchase required" });
      }

      const progress = await storage.markLessonComplete(
        userId,
        req.params.id,
        lesson.courseId,
        req.body.quizScore
      );
      res.json(progress);
    } catch (error) {
      console.error("Error completing lesson:", error);
      res.status(500).json({ message: "Failed to complete lesson" });
    }
  });

  // Purchase routes
  app.get("/api/purchases/:courseId", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const purchase = await storage.getUserPurchase(userId, req.params.courseId);
      if (purchase) return res.json(purchase);

      const profile = await storage.getProfile(userId);
      if (profile?.isSubscribed && profile.subscriptionExpiresAt && new Date(profile.subscriptionExpiresAt) > new Date()) {
        return res.json({ type: "subscription", userId, courseId: req.params.courseId });
      }

      res.json(null);
    } catch (error) {
      console.error("Error fetching purchase:", error);
      res.status(500).json({ message: "Failed to fetch purchase" });
    }
  });

  app.post("/api/purchases", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const schema = z.object({
        courseId: z.string().optional(),
        type: z.enum(["course", "subscription"]).default("course"),
        amount: z.string().default("0"),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
      }

      if (parsed.data.courseId) {
        const existing = await storage.getUserPurchase(userId, parsed.data.courseId);
        if (existing) return res.json(existing);
      }

      const purchase = await storage.createPurchase({
        userId,
        courseId: parsed.data.courseId,
        type: parsed.data.type,
        amount: parsed.data.amount,
      });

      res.json(purchase);
    } catch (error) {
      console.error("Error creating purchase:", error);
      res.status(500).json({ message: "Failed to create purchase" });
    }
  });

  // Progress routes
  app.get("/api/progress/:courseId", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const progress = await storage.getCourseProgress(userId, req.params.courseId);
      res.json(progress);
    } catch (error) {
      console.error("Error fetching progress:", error);
      res.status(500).json({ message: "Failed to fetch progress" });
    }
  });

  // Review routes
  app.get("/api/courses/:id/reviews", async (req: Request, res: Response) => {
    try {
      const reviews = await storage.getCourseReviews(req.params.id);
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  app.post("/api/courses/:id/reviews", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      // Check if user has access to the course
      const access = await hasAccess(userId, req.params.id);
      if (!access) {
        return res.status(403).json({ message: "You must purchase this course to leave a review" });
      }

      // Check if user has completed at least 30% of the course
      const lessons = await storage.getCourseLessons(req.params.id);
      const progress = await storage.getCourseProgress(userId, req.params.id);
      const completedCount = progress.filter(p => p.completed).length;
      const completionThreshold = Math.ceil(lessons.length * 0.3);

      if (completedCount < completionThreshold) {
        return res.status(403).json({ 
          message: `Complete at least ${completionThreshold} lessons to leave a review` 
        });
      }

      const schema = insertReviewSchema.omit({ userId: true, courseId: true });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
      }

      const review = await storage.createReview({
        userId,
        courseId: req.params.id,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      });
      res.json(review);
    } catch (error) {
      console.error("Error creating review:", error);
      res.status(500).json({ message: "Failed to create review" });
    }
  });

  // Certificate routes
  app.get("/api/certificates", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const certificates = await storage.getUserCertificates(userId);
      res.json(certificates);
    } catch (error) {
      console.error("Error fetching certificates:", error);
      res.status(500).json({ message: "Failed to fetch certificates" });
    }
  });

  app.post("/api/courses/:id/certificate", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const existing = await storage.getCertificate(userId, req.params.id);
      if (existing) return res.json(existing);

      // Check access
      const access = await hasAccess(userId, req.params.id);
      if (!access) {
        return res.status(403).json({ message: "Purchase required" });
      }

      const lessons = await storage.getCourseLessons(req.params.id);
      const progress = await storage.getCourseProgress(userId, req.params.id);
      const completedCount = progress.filter(p => p.completed).length;

      if (completedCount < lessons.length) {
        return res.status(400).json({ message: "Course not yet completed" });
      }

      const certificate = await storage.createCertificate({
        userId,
        courseId: req.params.id,
        certificateNumber: `CERT-${randomUUID().slice(0, 8).toUpperCase()}`,
      });
      res.json(certificate);
    } catch (error) {
      console.error("Error creating certificate:", error);
      res.status(500).json({ message: "Failed to create certificate" });
    }
  });

  // Enrolled courses route
  app.get("/api/enrolled-courses", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const courses = await storage.getEnrolledCourses(userId);
      res.json(courses);
    } catch (error) {
      console.error("Error fetching enrolled courses:", error);
      res.status(500).json({ message: "Failed to fetch enrolled courses" });
    }
  });

  // Instructor courses route
  app.get("/api/instructor/courses", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const courses = await storage.getInstructorCourses(userId);
      res.json(courses);
    } catch (error) {
      console.error("Error fetching instructor courses:", error);
      res.status(500).json({ message: "Failed to fetch instructor courses" });
    }
  });

  return httpServer;
}
