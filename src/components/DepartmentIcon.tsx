import {
  BedDouble,
  BellRing,
  CreditCard,
  Luggage,
  MessageSquareHeart,
  ShieldCheck,
  Utensils,
  Wrench,
} from 'lucide-react';
import { DepartmentCategory } from '../types/hoteltalk';

interface DepartmentIconProps {
  iconName: DepartmentCategory['iconName'];
  className?: string;
}

export function DepartmentIcon({ iconName, className = 'w-5 h-5' }: DepartmentIconProps) {
  switch (iconName) {
    case 'bell-ring':
      return <BellRing className={className} aria-hidden="true" />;
    case 'bed-double':
      return <BedDouble className={className} aria-hidden="true" />;
    case 'utensils':
      return <Utensils className={className} aria-hidden="true" />;
    case 'luggage':
      return <Luggage className={className} aria-hidden="true" />;
    case 'wrench':
      return <Wrench className={className} aria-hidden="true" />;
    case 'message-square-heart':
      return <MessageSquareHeart className={className} aria-hidden="true" />;
    case 'shield-check':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'credit-card':
      return <CreditCard className={className} aria-hidden="true" />;
    default:
      return <BellRing className={className} aria-hidden="true" />;
  }
}
