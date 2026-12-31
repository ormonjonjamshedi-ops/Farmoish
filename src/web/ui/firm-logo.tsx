import { Icon } from './icons';

/** A firm's logo in a ring, or the sign of a firm when it has none. The firm's name always stands beside it. */
export const FirmLogo = ({ logoId }: { logoId: string | null }) => logoId
  ? <img className="ring" src={`/api/files/${logoId}?size=small`} alt="" loading="lazy" />
  : <span className="ring"><Icon name="firm" size={30} /></span>;
