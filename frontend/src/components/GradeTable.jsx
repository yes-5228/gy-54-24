import { History, Lock, LockOpen, X } from "lucide-react";
import { useState } from "react";
import { api } from "../api/client";

const statusMap = {
  pending: "待处理",
  approved: "已通过",
  rejected: "已驳回",
};

export default function GradeTable({ grades, compact = false, onScoreChange, onLock, onUnlock, showHistory = true }) {
  const [changes, setChanges] = useState([]);
  const [showChangeModal, setShowChangeModal] = useState(false);
  const [currentGrade, setCurrentGrade] = useState(null);

  const loadChanges = async (gradeId) => {
    try {
      const data = await api.getGradeChanges(gradeId);
      setChanges(data);
    } catch (error) {
      setChanges([]);
    }
  };

  const openHistory = (grade) => {
    setCurrentGrade(grade);
    setShowChangeModal(true);
    loadChanges(grade.id);
  };

  const closeHistory = () => {
    setShowChangeModal(false);
    setCurrentGrade(null);
    setChanges([]);
  };

  if (!grades.length) {
    return <div className="empty">暂无成绩记录</div>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {!compact && <th>学号</th>}
            {!compact && <th>姓名</th>}
            <th>课程</th>
            <th>学期</th>
            <th>学分</th>
            <th>成绩</th>
            <th>绩点</th>
            <th>等级</th>
            <th>状态</th>
            <th>申诉</th>
            {showHistory && <th>变更记录</th>}
            {(onLock || onUnlock) && <th>操作</th>}
          </tr>
        </thead>
        <tbody>
          {grades.map((grade) => (
            <tr key={grade.id} className={grade.isLocked ? "grade-locked" : ""}>
              {!compact && <td>{grade.student.studentNo}</td>}
              {!compact && <td>{grade.student.name}</td>}
              <td>
                <strong>{grade.courseName}</strong>
                <span>{grade.courseCode}</span>
              </td>
              <td>{grade.semester}</td>
              <td>{grade.credit}</td>
              <td>
                {onScoreChange && !grade.isLocked ? (
                  <input
                    className="score-input"
                    min="0"
                    max="100"
                    type="number"
                    value={grade.score}
                    onChange={(event) => onScoreChange(grade.id, event.target.value)}
                  />
                ) : (
                  <span className={grade.isLocked ? "locked-score" : ""}>{grade.score}</span>
                )}
              </td>
              <td>{grade.gpaPoint.toFixed(1)}</td>
              <td>{grade.letter}</td>
              <td>
                {grade.isLocked ? (
                  <span className="status locked">
                    <Lock size={14} />
                    已锁定
                  </span>
                ) : (
                  <span className="status unlocked">
                    <LockOpen size={14} />
                    待审核
                  </span>
                )}
              </td>
              <td>
                {grade.appealStatus ? (
                  <span className={`status ${grade.appealStatus}`}>{statusMap[grade.appealStatus]}</span>
                ) : (
                  <span className="muted">无</span>
                )}
              </td>
              {showHistory && (
                <td>
                  <button
                    className="row-action history"
                    onClick={() => openHistory(grade)}
                    type="button"
                    title="查看变更记录"
                  >
                    <History size={14} />
                    历史
                  </button>
                </td>
              )}
              {(onLock || onUnlock) && (
                <td>
                  <div className="row-actions">
                    {!grade.isLocked && onLock && (
                      <button className="row-action lock" onClick={() => onLock(grade.id)} type="button">
                        <Lock size={14} />
                        审核锁定
                      </button>
                    )}
                    {grade.isLocked && onUnlock && (
                      <button className="row-action unlock" onClick={() => onUnlock(grade.id)} type="button">
                        <LockOpen size={14} />
                        解锁
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    {showChangeModal && currentGrade && (
      <div className="modal-overlay" onClick={closeHistory}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>成绩变更记录</h3>
            <button className="modal-close" onClick={closeHistory} type="button">
              <X size={18} />
            </button>
          </div>
          <div className="modal-body">
            <p style={{ marginBottom: "12px", color: "#64748b" }}>
              <strong>{currentGrade.courseName}</strong>（{currentGrade.student?.name || ""}）
            </p>
            {changes.length === 0 ? (
              <div className="empty">暂无变更记录</div>
            ) : (
              <div className="change-list">
                {changes.map((change) => (
                  <div className="change-item" key={change.id}>
                    <div className="change-score">
                      <span className="old-score">{change.oldScore}</span>
                      <span className="change-arrow">→</span>
                      <span className="new-score">{change.newScore}</span>
                    </div>
                    <div className="change-info">
                      <p className="change-reason">{change.reason || "无变更原因"}</p>
                      <p className="change-meta">
                        操作人：{change.operator || "未知"} · {new Date(change.createdAt).toLocaleString("zh-CN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    )}
  );
}
