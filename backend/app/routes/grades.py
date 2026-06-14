from flask import Blueprint, jsonify, request

from ..models import Grade
from ..services.grade_service import create_grade, list_grades, lock_grade, unlock_grade, update_grade, get_grade_changes
from ..utils.validation import require_fields, validate_score

grades_bp = Blueprint("grades", __name__)


@grades_bp.get("")
def index():
    return jsonify([grade.to_dict() for grade in list_grades()])


@grades_bp.post("")
def create():
    payload = request.get_json() or {}
    missing = require_fields(
        payload,
        ["studentNo", "studentName", "courseCode", "courseName", "credit", "score", "semester", "teacher"],
    )
    if missing:
        return jsonify({"message": f"缺少字段: {', '.join(missing)}"}), 400

    error = validate_score(payload["score"])
    if error:
        return jsonify({"message": error}), 400

    grade = create_grade(payload)
    return jsonify(grade.to_dict()), 201


@grades_bp.put("/<int:grade_id>")
def update(grade_id):
    grade = Grade.query.get_or_404(grade_id)
    payload = request.get_json() or {}
    if "score" in payload:
        error = validate_score(payload["score"])
        if error:
            return jsonify({"message": error}), 400

    updated, error = update_grade(grade, payload)
    if error:
        return jsonify({"message": error}), 400
    return jsonify(updated.to_dict())


@grades_bp.post("/<int:grade_id>/lock")
def lock(grade_id):
    grade = Grade.query.get_or_404(grade_id)
    locked, message = lock_grade(grade)
    return jsonify({"grade": locked.to_dict(), "message": message})


@grades_bp.post("/<int:grade_id>/unlock")
def unlock(grade_id):
    grade = Grade.query.get_or_404(grade_id)
    unlocked, message = unlock_grade(grade)
    return jsonify({"grade": unlocked.to_dict(), "message": message})


@grades_bp.get("/<int:grade_id>/changes")
def list_changes(grade_id):
    grade = Grade.query.get_or_404(grade_id)
    changes = get_grade_changes(grade)
    return jsonify([change.to_dict() for change in changes])
