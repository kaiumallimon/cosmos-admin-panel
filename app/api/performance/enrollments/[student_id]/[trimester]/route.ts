import { NextResponse } from 'next/server';
import { withAnyAuth, AuthenticatedRequest } from '@/lib/api-middleware';
import { getCollection } from '@/lib/mongodb';
import { Document } from 'mongodb';

interface StudentCourse extends Document {
  enrollment_id: string;
  student_id: string;
  course_id: string;
  course_title: string;
  credit: number;
  trimester: string;
  section?: string;
  faculty?: string;
  ct_count?: number;
  assignment_count?: number;
  created_at?: Date;
  updated_at?: Date;
}

/**
 * GET /api/performance/enrollments/[student_id]/[trimester]
 *
 * Returns enrollments for a specific student filtered by a required trimester
 * path parameter. Unlike the parent route (which returns all enrollments when
 * no trimester query-param is supplied), this endpoint ALWAYS scopes to a
 * single trimester, preventing unintended full-list responses.
 */
export const GET = withAnyAuth(
  async (
    _req: AuthenticatedRequest,
    context: { params: Promise<{ student_id: string; trimester: string }> },
  ) => {
    try {
      const { student_id, trimester } = await context.params;

      if (!trimester || !student_id) {
        return NextResponse.json(
          { error: 'student_id and trimester path parameters are required' },
          { status: 400 },
        );
      }

      const collection = await getCollection<StudentCourse>('student_courses');

      const enrollments = await collection
        .find({ student_id, trimester })
        .toArray();

      const result = enrollments.map((e) => ({
        enrollment_id: e.enrollment_id ?? String(e._id),
        student_id: e.student_id,
        course_id: e.course_id,
        course_title: e.course_title,
        credit: e.credit,
        trimester: e.trimester,
        section: e.section ?? null,
        faculty: e.faculty ?? null,
        ct_count: e.ct_count ?? 0,
        assignment_count: e.assignment_count ?? 0,
      }));

      return NextResponse.json(result);
    } catch (err: unknown) {
      console.error('enrollments-by-trimester fetch error:', err);
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'Something went wrong' },
        { status: 500 },
      );
    }
  },
);
