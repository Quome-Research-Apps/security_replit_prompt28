import { 
  courses, lessons, quizQuestions, resources, purchases, lessonProgress, reviews, certificates, userProfiles,
  type Course, type InsertCourse, type Lesson, type InsertLesson, 
  type QuizQuestion, type InsertQuizQuestion, type Resource, type InsertResource,
  type Purchase, type InsertPurchase, type LessonProgress, type InsertLessonProgress,
  type Review, type InsertReview, type Certificate, type InsertCertificate,
  type UserProfile, type InsertUserProfile
} from "@shared/schema";
import { users, type User } from "@shared/models/auth";
import { db } from "./db";
import { eq, and, desc, sql, avg, count } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // User Profiles
  getProfile(userId: string): Promise<UserProfile | undefined>;
  createOrUpdateProfile(data: InsertUserProfile): Promise<UserProfile>;
  
  // Courses
  getCourse(id: string): Promise<Course | undefined>;
  getCourseWithDetails(id: string): Promise<any>;
  getAllCourses(): Promise<any[]>;
  getInstructorCourses(instructorId: string): Promise<any[]>;
  createCourse(data: InsertCourse): Promise<Course>;
  updateCourse(id: string, data: Partial<InsertCourse>): Promise<Course | undefined>;
  
  // Lessons
  getLesson(id: string): Promise<Lesson | undefined>;
  getCourseLessons(courseId: string): Promise<Lesson[]>;
  createLesson(data: InsertLesson): Promise<Lesson>;
  
  // Quiz Questions
  getLessonQuizQuestions(lessonId: string): Promise<QuizQuestion[]>;
  createQuizQuestion(data: InsertQuizQuestion): Promise<QuizQuestion>;
  
  // Resources
  getLessonResources(lessonId: string): Promise<Resource[]>;
  createResource(data: InsertResource): Promise<Resource>;
  
  // Purchases
  getUserPurchase(userId: string, courseId: string): Promise<Purchase | undefined>;
  getUserPurchases(userId: string): Promise<Purchase[]>;
  createPurchase(data: InsertPurchase): Promise<Purchase>;
  
  // Progress
  getLessonProgress(userId: string, lessonId: string): Promise<LessonProgress | undefined>;
  getCourseProgress(userId: string, courseId: string): Promise<LessonProgress[]>;
  markLessonComplete(userId: string, lessonId: string, courseId: string, quizScore?: number): Promise<LessonProgress>;
  
  // Reviews
  getCourseReviews(courseId: string): Promise<any[]>;
  createReview(data: InsertReview): Promise<Review>;
  
  // Certificates
  getUserCertificates(userId: string): Promise<Certificate[]>;
  getCertificate(userId: string, courseId: string): Promise<Certificate | undefined>;
  createCertificate(data: InsertCertificate): Promise<Certificate>;
  
  // Enrolled Courses
  getEnrolledCourses(userId: string): Promise<any[]>;
}

export class DatabaseStorage implements IStorage {
  // User Profiles
  async getProfile(userId: string): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
    return profile;
  }

  async createOrUpdateProfile(data: InsertUserProfile): Promise<UserProfile> {
    const existing = await this.getProfile(data.userId);
    if (existing) {
      const [updated] = await db
        .update(userProfiles)
        .set(data)
        .where(eq(userProfiles.userId, data.userId))
        .returning();
      return updated;
    }
    const [profile] = await db.insert(userProfiles).values(data).returning();
    return profile;
  }

  // Courses
  async getCourse(id: string): Promise<Course | undefined> {
    const [course] = await db.select().from(courses).where(eq(courses.id, id));
    return course;
  }

  async getCourseWithDetails(id: string): Promise<any> {
    const [course] = await db.select().from(courses).where(eq(courses.id, id));
    if (!course) return undefined;

    const [instructor] = await db.select().from(users).where(eq(users.id, course.instructorId));
    const courseLessons = await db.select().from(lessons).where(eq(lessons.courseId, id));
    const courseReviews = await db.select().from(reviews).where(eq(reviews.courseId, id));

    const totalDuration = courseLessons.reduce((sum, l) => sum + (l.duration || 0), 0);
    const avgRating = courseReviews.length > 0 
      ? courseReviews.reduce((sum, r) => sum + r.rating, 0) / courseReviews.length 
      : 0;

    return {
      ...course,
      instructor,
      lessonCount: courseLessons.length,
      totalDuration,
      averageRating: avgRating,
      reviewCount: courseReviews.length,
    };
  }

  async getAllCourses(): Promise<any[]> {
    const allCourses = await db.select().from(courses).where(eq(courses.isPublished, true)).orderBy(desc(courses.createdAt));
    
    const result = await Promise.all(allCourses.map(async (course) => {
      const [instructor] = await db.select().from(users).where(eq(users.id, course.instructorId));
      const courseLessons = await db.select().from(lessons).where(eq(lessons.courseId, course.id));
      const courseReviews = await db.select().from(reviews).where(eq(reviews.courseId, course.id));

      const totalDuration = courseLessons.reduce((sum, l) => sum + (l.duration || 0), 0);
      const avgRating = courseReviews.length > 0 
        ? courseReviews.reduce((sum, r) => sum + r.rating, 0) / courseReviews.length 
        : 0;

      return {
        ...course,
        instructorName: instructor ? `${instructor.firstName || ""} ${instructor.lastName || ""}`.trim() : "Unknown",
        lessonCount: courseLessons.length,
        totalDuration,
        averageRating: avgRating,
        reviewCount: courseReviews.length,
      };
    }));

    return result;
  }

  async getInstructorCourses(instructorId: string): Promise<any[]> {
    const instructorCourses = await db.select().from(courses).where(eq(courses.instructorId, instructorId)).orderBy(desc(courses.createdAt));
    
    const result = await Promise.all(instructorCourses.map(async (course) => {
      const courseLessons = await db.select().from(lessons).where(eq(lessons.courseId, course.id));
      const courseReviews = await db.select().from(reviews).where(eq(reviews.courseId, course.id));
      const coursePurchases = await db.select().from(purchases).where(eq(purchases.courseId, course.id));

      const avgRating = courseReviews.length > 0 
        ? courseReviews.reduce((sum, r) => sum + r.rating, 0) / courseReviews.length 
        : 0;

      return {
        ...course,
        lessonCount: courseLessons.length,
        enrollmentCount: coursePurchases.length,
        averageRating: avgRating,
      };
    }));

    return result;
  }

  async createCourse(data: InsertCourse): Promise<Course> {
    const [course] = await db.insert(courses).values(data).returning();
    return course;
  }

  async updateCourse(id: string, data: Partial<InsertCourse>): Promise<Course | undefined> {
    const [course] = await db.update(courses).set({ ...data, updatedAt: new Date() }).where(eq(courses.id, id)).returning();
    return course;
  }

  // Lessons
  async getLesson(id: string): Promise<Lesson | undefined> {
    const [lesson] = await db.select().from(lessons).where(eq(lessons.id, id));
    return lesson;
  }

  async getCourseLessons(courseId: string): Promise<Lesson[]> {
    return db.select().from(lessons).where(eq(lessons.courseId, courseId)).orderBy(lessons.order);
  }

  async createLesson(data: InsertLesson): Promise<Lesson> {
    const [lesson] = await db.insert(lessons).values(data).returning();
    return lesson;
  }

  // Quiz Questions
  async getLessonQuizQuestions(lessonId: string): Promise<QuizQuestion[]> {
    return db.select().from(quizQuestions).where(eq(quizQuestions.lessonId, lessonId)).orderBy(quizQuestions.order);
  }

  async createQuizQuestion(data: InsertQuizQuestion): Promise<QuizQuestion> {
    const [question] = await db.insert(quizQuestions).values(data).returning();
    return question;
  }

  // Resources
  async getLessonResources(lessonId: string): Promise<Resource[]> {
    return db.select().from(resources).where(eq(resources.lessonId, lessonId));
  }

  async createResource(data: InsertResource): Promise<Resource> {
    const [resource] = await db.insert(resources).values(data).returning();
    return resource;
  }

  // Purchases
  async getUserPurchase(userId: string, courseId: string): Promise<Purchase | undefined> {
    const [purchase] = await db.select().from(purchases).where(
      and(eq(purchases.userId, userId), eq(purchases.courseId, courseId))
    );
    return purchase;
  }

  async getUserPurchases(userId: string): Promise<Purchase[]> {
    return db.select().from(purchases).where(eq(purchases.userId, userId));
  }

  async createPurchase(data: InsertPurchase): Promise<Purchase> {
    const [purchase] = await db.insert(purchases).values(data).returning();
    return purchase;
  }

  // Progress
  async getLessonProgress(userId: string, lessonId: string): Promise<LessonProgress | undefined> {
    const [progress] = await db.select().from(lessonProgress).where(
      and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, lessonId))
    );
    return progress;
  }

  async getCourseProgress(userId: string, courseId: string): Promise<LessonProgress[]> {
    return db.select().from(lessonProgress).where(
      and(eq(lessonProgress.userId, userId), eq(lessonProgress.courseId, courseId))
    );
  }

  async markLessonComplete(userId: string, lessonId: string, courseId: string, quizScore?: number): Promise<LessonProgress> {
    const existing = await this.getLessonProgress(userId, lessonId);
    if (existing) {
      const [updated] = await db.update(lessonProgress)
        .set({ completed: true, completedAt: new Date(), quizScore })
        .where(eq(lessonProgress.id, existing.id))
        .returning();
      return updated;
    }
    const [progress] = await db.insert(lessonProgress).values({
      userId,
      lessonId,
      courseId,
      completed: true,
      completedAt: new Date(),
      quizScore,
    }).returning();
    return progress;
  }

  // Reviews
  async getCourseReviews(courseId: string): Promise<any[]> {
    const courseReviews = await db.select().from(reviews).where(eq(reviews.courseId, courseId)).orderBy(desc(reviews.createdAt));
    
    const result = await Promise.all(courseReviews.map(async (review) => {
      const [user] = await db.select().from(users).where(eq(users.id, review.userId));
      return { ...review, user };
    }));

    return result;
  }

  async createReview(data: InsertReview): Promise<Review> {
    const [review] = await db.insert(reviews).values(data).returning();
    return review;
  }

  // Certificates
  async getUserCertificates(userId: string): Promise<Certificate[]> {
    return db.select().from(certificates).where(eq(certificates.userId, userId));
  }

  async getCertificate(userId: string, courseId: string): Promise<Certificate | undefined> {
    const [cert] = await db.select().from(certificates).where(
      and(eq(certificates.userId, userId), eq(certificates.courseId, courseId))
    );
    return cert;
  }

  async createCertificate(data: InsertCertificate): Promise<Certificate> {
    const [cert] = await db.insert(certificates).values(data).returning();
    return cert;
  }

  // Enrolled Courses
  async getEnrolledCourses(userId: string): Promise<any[]> {
    const userPurchases = await db.select().from(purchases).where(eq(purchases.userId, userId));
    
    const result = await Promise.all(userPurchases.filter(p => p.courseId).map(async (purchase) => {
      const [course] = await db.select().from(courses).where(eq(courses.id, purchase.courseId!));
      if (!course) return null;

      const courseLessons = await db.select().from(lessons).where(eq(lessons.courseId, course.id));
      const userProgress = await this.getCourseProgress(userId, course.id);
      
      const completedCount = userProgress.filter(p => p.completed).length;
      const progress = courseLessons.length > 0 
        ? Math.round((completedCount / courseLessons.length) * 100)
        : 0;

      return {
        ...course,
        progress,
        totalLessons: courseLessons.length,
        completedLessons: completedCount,
      };
    }));

    return result.filter(Boolean);
  }
}

export const storage = new DatabaseStorage();
