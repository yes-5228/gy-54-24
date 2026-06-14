from datetime import datetime

from ..extensions import db
from ..models import Grade, GradeChange, Student
from .gpa import calculate_summary


def list_grades():
    return Grade.query.order_by(Grade.updated_at.desc()).all()


def get_or_create_student(student_no, name, major="", class_name=""):
    student = Student.query.filter_by(student_no=student_no).first()
    if student:
        student.name = name or student.name
        student.major = major if major is not None else student.major
        student.class_name = class_name if class_name is not None else student.class_name
        return student

    student = Student(
        student_no=student_no,
        name=name,
        major=major or "",
        class_name=class_name or "",
    )
    db.session.add(student)
    return student


def create_grade(payload):
    student = get_or_create_student(
        payload["studentNo"],
        payload["studentName"],
        payload.get("major", ""),
        payload.get("className", ""),
    )
    grade = Grade(
        student=student,
        course_code=payload["courseCode"],
        course_name=payload["courseName"],
        credit=float(payload["credit"]),
        score=float(payload["score"]),
        semester=payload["semester"],
        teacher=payload["teacher"],
    )
    db.session.add(grade)
    db.session.commit()
    return grade


def update_grade(grade, payload, force=False, reason="", operator=""):
    if not force and grade.is_locked:
        return None, "成绩已审核锁定，无法直接编辑，请通过成绩变更流程修改"

    if "score" in payload and float(payload["score"]) != grade.score:
        old_score = grade.score
        new_score = float(payload["score"])
        change = GradeChange(
            grade=grade,
            old_score=old_score,
            new_score=new_score,
            reason=reason,
            operator=operator,
        )
        db.session.add(change)

    if "courseCode" in payload:
        grade.course_code = payload["courseCode"]
    if "courseName" in payload:
        grade.course_name = payload["courseName"]
    if "credit" in payload:
        grade.credit = float(payload["credit"])
    if "score" in payload:
        grade.score = float(payload["score"])
    if "semester" in payload:
        grade.semester = payload["semester"]
    if "teacher" in payload:
        grade.teacher = payload["teacher"]
    db.session.commit()
    return grade, None


def lock_grade(grade):
    if grade.is_locked:
        return grade, "成绩已处于锁定状态"
    grade.is_locked = True
    grade.locked_at = datetime.utcnow()
    db.session.commit()
    return grade, None


def unlock_grade(grade):
    if not grade.is_locked:
        return grade, "成绩未处于锁定状态"
    grade.is_locked = False
    grade.locked_at = None
    db.session.commit()
    return grade, None


def update_score_via_appeal(grade, new_score, reason="", operator=""):
    old_score = grade.score
    if old_score == new_score:
        return grade, None
    change = GradeChange(
        grade=grade,
        old_score=old_score,
        new_score=new_score,
        reason=reason,
        operator=operator,
    )
    db.session.add(change)
    grade.score = new_score
    db.session.commit()
    return grade, None


def get_grade_changes(grade):
    return sorted(grade.changes, key=lambda c: c.created_at, reverse=True)


def get_transcript(student_no):
    student = Student.query.filter_by(student_no=student_no).first()
    if not student:
        return None
    grades = Grade.query.filter_by(student_id=student.id).order_by(Grade.semester.desc(), Grade.course_code).all()
    return {
        "student": student.to_dict(),
        "summary": calculate_summary(grades),
        "grades": [grade.to_dict() for grade in grades],
    }
