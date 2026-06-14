import { CheckCircle2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api/client";
import Notice from "../components/Notice";

const statusLabel = {
  pending: "待处理",
  approved: "已通过",
  rejected: "已驳回",
};

export default function AppealsPage() {
  const [appeals, setAppeals] = useState([]);
  const [notice, setNotice] = useState(null);
  const [editingAppeal, setEditingAppeal] = useState(null);
  const [newScore, setNewScore] = useState("");
  const [teacherResponse, setTeacherResponse] = useState("");

  const loadAppeals = async () => {
    setAppeals(await api.listAppeals());
  };

  useEffect(() => {
    loadAppeals().catch((error) => setNotice({ type: "error", message: error.message }));
  }, []);

  const openApprove = (appeal) => {
    setEditingAppeal(appeal.id);
    setNewScore(String(appeal.score));
    setTeacherResponse("");
  };

  const closeApprove = () => {
    setEditingAppeal(null);
    setNewScore("");
    setTeacherResponse("");
  };

  const approveAppeal = async (appeal) => {
    if (!newScore || isNaN(Number(newScore))) {
      setNotice({ type: "error", message: "请输入有效的新成绩" });
      return;
    }
    try {
      await api.updateAppeal(appeal.id, {
        status: "approved",
        newScore: Number(newScore),
        teacherResponse: teacherResponse || "已复核，申诉通过，成绩已变更。",
      });
      setNotice({ type: "success", message: "申诉已通过，成绩已更新" });
      closeApprove();
      await loadAppeals();
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    }
  };

  const rejectAppeal = async (appeal) => {
    try {
      await api.updateAppeal(appeal.id, {
        status: "rejected",
        teacherResponse: "已复核，原成绩无误。",
      });
      setNotice({ type: "success", message: "申诉已驳回" });
      await loadAppeals();
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    }
  };

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <h1>成绩申诉处理</h1>
          <p>教师查看学生申诉，并给出处理结果。</p>
        </div>
      </header>
      <Notice notice={notice} />
      <div className="appeal-list">
        {appeals.map((appeal) => (
          <article className="appeal-card" key={appeal.id}>
            <div>
              <div className="appeal-title">
                <strong>{appeal.courseName}</strong>
                <span className={`status ${appeal.status}`}>{statusLabel[appeal.status]}</span>
              </div>
              <p>
                {appeal.studentName}（{appeal.studentNo}）当前成绩 <strong>{appeal.score}</strong> 分
                {appeal.newScore !== null && appeal.newScore !== undefined && appeal.status === "approved" && (
                  <span> → 变更后 <strong>{appeal.newScore}</strong> 分</span>
                )}
              </p>
              <blockquote>{appeal.reason}</blockquote>
              {appeal.teacherResponse && <p className="response">{appeal.teacherResponse}</p>}

              {editingAppeal === appeal.id && (
                <div className="approve-form">
                  <label>
                    新成绩
                    <input
                      min="0"
                      max="100"
                      type="number"
                      value={newScore}
                      onChange={(e) => setNewScore(e.target.value)}
                    />
                  </label>
                  <label>
                    教师回复
                    <textarea
                      value={teacherResponse}
                      onChange={(e) => setTeacherResponse(e.target.value)}
                      rows="3"
                      placeholder="请输入复核说明"
                    />
                  </label>
                  <div className="form-actions">
                    <button className="primary-action" onClick={() => approveAppeal(appeal)} type="button">
                      <CheckCircle2 size={18} />
                      确认通过并变更成绩
                    </button>
                    <button onClick={closeApprove} type="button">
                      取消
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="appeal-actions">
              {appeal.status === "pending" && (
                <>
                  <button onClick={() => openApprove(appeal)} type="button">
                    <CheckCircle2 size={18} />
                    通过
                  </button>
                  <button onClick={() => rejectAppeal(appeal)} type="button">
                    <XCircle size={18} />
                    驳回
                  </button>
                </>
              )}
              {appeal.status !== "pending" && (
                <span className="muted">已处理</span>
              )}
            </div>
          </article>
        ))}
        {!appeals.length && <div className="empty">暂无申诉记录</div>}
      </div>
    </section>
  );
}
