import {
  Cloud,
  Cpu,
  Globe2,
  HardDrive,
  Network,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import type { ConceptStudyMeta } from '@/modules/learning/catalog-meta';

export function CategoryIcon({
  iconKey,
  className = 'h-5 w-5',
}: {
  iconKey: ConceptStudyMeta['iconKey'];
  className?: string;
}) {
  switch (iconKey) {
    case 'globe':
      return <Globe2 className={className} aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'cpu':
      return <Cpu className={className} aria-hidden="true" />;
    case 'hard-drive':
      return <HardDrive className={className} aria-hidden="true" />;
    case 'network':
      return <Network className={className} aria-hidden="true" />;
    case 'wallet':
      return <Wallet className={className} aria-hidden="true" />;
    default:
      return <Cloud className={className} aria-hidden="true" />;
  }
}
