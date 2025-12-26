
import React from 'react';
import { WaitlistStatus } from '../types';

interface StatusBadgeProps {
  status: WaitlistStatus;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const styles = {
    [WaitlistStatus.WAITING]: 'bg-amber-100 text-amber-700 border-amber-200',
    [WaitlistStatus.NOTIFIED]: 'bg-blue-100 text-blue-700 border-blue-200',
    [WaitlistStatus.SEATED]: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    [WaitlistStatus.CANCELLED]: 'bg-rose-100 text-rose-700 border-rose-200',
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-semibold border ${styles[status]}`}>
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
};

export default StatusBadge;
