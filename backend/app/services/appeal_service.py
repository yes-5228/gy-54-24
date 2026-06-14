from ..extensions import db
from ..models import Appeal, Grade
from .grade_service import update_score_via_appeal


VALID_STATUSES = {"pending", "approved", "rejected"}


def create_appeal(payload):
    grade = Grade.query.get(payload["gradeId"])
    if not grade:
        return None, "成绩记录不存在"
    if grade.student.student_no != payload["studentNo"]:
        return None, "学号与成绩记录不匹配"
    if not grade.is_locked:
        return None, "成绩尚未审核锁定，暂不能发起申诉"

    appeal = Appeal(
        grade=grade,
        student_no=payload["studentNo"],
        reason=payload["reason"],
    )
    db.session.add(appeal)
    db.session.commit()
    return appeal, None


def update_appeal(appeal, payload):
    from ..utils.validation import validate_score

    status = payload.get("status", appeal.status)
    if status not in VALID_STATUSES:
        return None, "申诉状态无效"

    old_status = appeal.status
    appeal.status = status
    appeal.teacher_response = payload.get("teacherResponse", appeal.teacher_response)

    if status == "approved" and "newScore" in payload and payload["newScore"] is not None:
        new_score = float(payload["newScore"])
        error = validate_score(new_score)
        if error:
            return None, error
        appeal.new_score = new_score
        if old_status != "approved":
            _, err = update_score_via_appeal(
                appeal.grade,
                new_score,
                reason=appeal.reason,
                operator="申诉通过",
            )
            if err:
                return None, err

    db.session.commit()
    return appeal, None
