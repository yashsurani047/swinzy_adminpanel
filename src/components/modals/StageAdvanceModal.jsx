import React, { useState, useEffect } from 'react';
import { X, ArrowRight, Calendar, Video, FileText, CheckCircle, AlertTriangle } from 'lucide-react';
import { ONBOARDING_STAGES } from '../../services/partnerService';

export default function StageAdvanceModal({
  isOpen,
  applicant = null,
  targetStage = null,
  onClose,
  onSubmit
}) {
  const [scheduledDate, setScheduledDate] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [stageNotes, setStageNotes] = useState('');

  useEffect(() => {
    if (isOpen && applicant) {
      setScheduledDate(applicant.scheduled_date || '');
      setMeetingLink(applicant.meeting_link || '');
      setStageNotes(applicant.stage_notes || '');
    }
  }, [isOpen, applicant]);

  if (!isOpen || !applicant) return null;

  const currentStageObj = ONBOARDING_STAGES.find(s => s.id === applicant.status) || ONBOARDING_STAGES[0];
  const targetStageObj = ONBOARDING_STAGES.find(s => s.id === targetStage) || currentStageObj;

  const isRejecting = targetStage === 'rejected';

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(applicant.id, targetStage, {
      scheduled_date: scheduledDate,
      meeting_link: meetingLink,
      stage_notes: stageNotes,
    });
  };

  return (
    <div className="modal-backdrop animate-fade" onClick={onClose}>
      <div
        className="modal-content animate-slide-up"
        style={{ maxWidth: '550px' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', color: isRejecting ? '#dc2626' : 'var(--text-main)' }}>
              {isRejecting ? 'Decline Partner Application' : `Advance Onboarding Round: ${targetStageObj.label}`}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Applicant: <strong>{applicant.name}</strong> • City: <strong>{applicant.city}</strong>
            </p>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '16px 0 6px' }}>
          {/* Round Transition Visual Box */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-card-alt, #f8fafc)',
            padding: '12px 16px',
            borderRadius: '10px',
            border: '1px solid var(--border-color)'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>Current Stage</span>
              <span style={{ fontSize: '0.88rem', fontWeight: '700', color: currentStageObj.color }}>
                {currentStageObj.label}
              </span>
            </div>

            <ArrowRight size={20} color="var(--text-muted)" />

            <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'right' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>New Round</span>
              <span style={{ fontSize: '0.88rem', fontWeight: '800', color: targetStageObj.color }}>
                {targetStageObj.label}
              </span>
            </div>
          </div>

          {/* Conditional inputs for Interview and Meeting rounds */}
          {(targetStage === 'interview' || targetStage === 'meeting') && (
            <>
              <div className="form-group">
                <label>Scheduled Round Date & Time</label>
                <div className="input-wrapper">
                  <Calendar className="input-icon" size={18} />
                  <input
                    type="datetime-local"
                    value={scheduledDate}
                    onChange={e => setScheduledDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Meeting Link / Location Venue</label>
                <div className="input-wrapper">
                  <Video className="input-icon" size={18} />
                  <input
                    type="text"
                    placeholder="e.g. https://meet.google.com/xyz-abc or Surat HQ Office"
                    value={meetingLink}
                    onChange={e => setMeetingLink(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label>{isRejecting ? 'Decline / Feedback Reason *' : 'Round Notes & Instructions for Applicant'}</label>
            <div className="input-wrapper" style={{ alignItems: 'flex-start' }}>
              <FileText className="input-icon" size={18} style={{ marginTop: '12px' }} />
              <textarea
                rows={3}
                placeholder={isRejecting ? "Explain reason for not proceeding..." : "Add specific notes, required documents, or instructions visible in applicant's tracker..."}
                value={stageNotes}
                onChange={e => setStageNotes(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 40px',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  backgroundColor: 'var(--bg-card)',
                  fontSize: '0.9rem'
                }}
                required={isRejecting}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className={isRejecting ? "btn-danger" : "btn-primary"}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: isRejecting ? '#dc2626' : undefined,
                color: '#ffffff'
              }}
            >
              {isRejecting ? <AlertTriangle size={16} /> : <CheckCircle size={16} />}
              <span>{isRejecting ? 'Confirm Decline' : `Advance to ${targetStageObj.label}`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
