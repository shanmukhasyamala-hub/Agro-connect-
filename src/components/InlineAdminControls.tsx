import React, { useState } from 'react';
import {
  Check,
  ClipboardCheck,
  Edit3,
  Eye,
  LogOut,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';

interface InlineCardAdminButtonsProps {
  itemLabel: string;
  testIdPrefix: string;
  onEdit: () => void;
  onDelete: () => Promise<void> | void;
  compact?: boolean;
  inline?: boolean;
}

/**
 * Top-right photo overlay (or inline row) edit & inline-confirm delete buttons.
 * Rendered ONLY when `canEditInline` is strictly true for the authorized admin.
 */
export const InlineCardAdminButtons: React.FC<InlineCardAdminButtonsProps> = ({
  itemLabel,
  testIdPrefix,
  onEdit,
  onDelete,
  compact = false,
  inline = false,
}) => {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleConfirmDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setBusy(true);
    try {
      await onDelete();
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <div
      className={
        inline
          ? 'inline-flex items-center gap-1 shrink-0'
          : 'absolute top-2.5 right-2.5 z-20 flex items-center gap-1'
      }
      onClick={(e) => e.stopPropagation()}
    >
      {confirming ? (
        <div className="inline-flex items-center gap-1 bg-white border border-[#9B2C2C] rounded-lg px-2 py-1 shadow-sm">
          <span className="text-[11px] font-semibold text-[#9B2C2C]">Delete?</span>
          <button
            type="button"
            disabled={busy}
            data-testid={`inline-confirm-delete-${testIdPrefix}`}
            onClick={handleConfirmDelete}
            aria-label={`Confirm delete ${itemLabel}`}
            className="px-1.5 py-0.5 rounded bg-[#9B2C2C] hover:bg-[#7A2020] text-white text-[11px] font-semibold inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
          >
            <Check className="w-3 h-3" />
            Yes
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              setConfirming(false);
            }}
            aria-label={`Cancel delete ${itemLabel}`}
            className="p-0.5 rounded text-[#55635B] hover:text-[#143A28] cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            data-testid={`inline-edit-${testIdPrefix}`}
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            aria-label={`Edit ${itemLabel}`}
            className={`${
              compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-[11.5px]'
            } rounded-md bg-[#143A28]/95 hover:bg-[#2D5A43] text-white border border-white/25 font-semibold inline-flex items-center gap-1 shadow-sm cursor-pointer transition-colors`}
          >
            <Pencil className="w-3 h-3 text-[#D99B26]" aria-hidden="true" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            data-testid={`inline-delete-${testIdPrefix}`}
            onClick={(e) => {
              e.stopPropagation();
              setConfirming(true);
            }}
            aria-label={`Delete ${itemLabel}`}
            className={`${
              compact ? 'p-1' : 'p-1.5'
            } rounded-md bg-white/95 hover:bg-[#FDF2F2] text-[#9B2C2C] border border-[#E5E3DC] hover:border-[#9B2C2C] shadow-sm cursor-pointer transition-colors`}
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
};

interface InlineSectionEditButtonProps {
  label?: string;
  testId: string;
  onClick: () => void;
  variant?: 'light' | 'dark';
}

export const InlineSectionEditButton: React.FC<InlineSectionEditButtonProps> = ({
  label = 'Edit Section',
  testId,
  onClick,
  variant = 'light',
}) => {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-semibold border cursor-pointer transition-colors shrink-0 ${
        variant === 'dark'
          ? 'bg-white/10 hover:bg-white/20 text-white border-white/30'
          : 'bg-white hover:bg-[#143A28] text-[#143A28] hover:text-white border-[#143A28]/35'
      }`}
    >
      <Edit3 className="w-3.5 h-3.5 text-[#D99B26]" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
};

interface InlineAddGridCardProps {
  title: string;
  subtitle: string;
  testId: string;
  onClick: () => void;
  minHeightClass?: string;
}

export const InlineAddGridCard: React.FC<InlineAddGridCardProps> = ({
  title,
  subtitle,
  testId,
  onClick,
  minHeightClass = 'min-h-[260px]',
}) => {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      className={`w-full ${minHeightClass} rounded-[12px] border-2 border-dashed border-[#2D5A43]/40 hover:border-[#143A28] bg-[#FAF9F5]/80 hover:bg-white p-6 flex flex-col items-center justify-center text-center gap-3 transition-colors cursor-pointer group`}
    >
      <span className="w-12 h-12 rounded-full bg-[#143A28] group-hover:bg-[#2D5A43] text-white flex items-center justify-center transition-colors">
        <Plus className="w-6 h-6 text-[#D99B26]" aria-hidden="true" />
      </span>
      <div className="space-y-1 max-w-[220px]">
        <p className="text-[15px] font-bold text-[#143A28]">{title}</p>
        <p className="text-[12.5px] text-[#55635B] leading-snug">{subtitle}</p>
      </div>
    </button>
  );
};

interface AdminEditBarProps {
  editMode: boolean;
  onToggleEditMode: () => void;
  isOnAdminDashboard: boolean;
  pendingCount: number;
  onOpenApprovals: () => void;
  onReturnStorefront: () => void;
  onSignOut: () => void;
}

/**
 * Floating control bar rendered ONLY for the verified Firebase Admin account.
 */
export const AdminEditBar: React.FC<AdminEditBarProps> = ({
  editMode,
  onToggleEditMode,
  isOnAdminDashboard,
  pendingCount,
  onOpenApprovals,
  onReturnStorefront,
  onSignOut,
}) => {
  return (
    <aside
      aria-label="Admin inline edit controls"
      data-testid="admin-edit-bar"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-24px)] max-w-[680px] bg-[#143A28] text-white border border-[#2D5A43] rounded-[12px] px-3 sm:px-4 py-2.5 shadow-lg flex flex-wrap items-center justify-between gap-2.5"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <ShieldCheck className="w-4 h-4 text-[#D99B26] shrink-0" aria-hidden="true" />
        <button
          type="button"
          role="switch"
          aria-checked={editMode}
          data-testid="admin-edit-mode-toggle"
          onClick={onToggleEditMode}
          className="inline-flex items-center gap-2 text-[12.5px] font-semibold cursor-pointer"
        >
          <span className="whitespace-nowrap">Admin Edit Mode:</span>
          <span
            className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold tracking-wide transition-colors ${
              editMode
                ? 'bg-[#D99B26] text-[#143A28]'
                : 'bg-white/15 text-[#DCE6E0] border border-white/20'
            }`}
          >
            {editMode ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {isOnAdminDashboard ? (
          <button
            type="button"
            data-testid="admin-bar-storefront"
            onClick={onReturnStorefront}
            className="px-2.5 py-1.5 rounded-lg bg-white text-[#143A28] hover:bg-[#FAF9F5] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            Live Storefront
          </button>
        ) : (
          <button
            type="button"
            data-testid="admin-bar-approvals"
            onClick={onOpenApprovals}
            className="px-2.5 py-1.5 rounded-lg bg-[#2D5A43] hover:bg-[#3A7054] text-white border border-white/15 text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#D99B26]" aria-hidden="true" />
            <span>Orders &amp; Approvals</span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-[#D99B26] text-[#143A28] text-[10.5px] font-mono font-bold tabular-nums">
                {pendingCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          data-testid="admin-bar-signout"
          onClick={onSignOut}
          aria-label="Sign out admin"
          className="px-2.5 py-1.5 rounded-lg border border-white/20 hover:bg-white/10 text-[#DCE6E0] hover:text-white text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </aside>
  );
};
