// "Nu ai acces la această pagină" (shared.js → noAccessView): an operator screen (DS-004, DS-011) for a Vizitator, a Cetățean or an
// unconfirmed account (D-022); `admin`: an admin screen (DS-006, DS-013), for every role but Admin (Bucata 15). Its title is the page's one <h1>.
import { Link } from '../router';
import { Icon } from './Icon';

export const NoAccess = ({ admin = false }: { admin?: boolean }) => (
  <div className="noaccess"><div className="msg msg-empty" role="alert"><span className="ico"><Icon id="i-lock" size="lg" /></span>
    <h1 className="msg-title">Nu ai acces la această pagină</h1>
    <p className="muted">{admin ? 'Pagina e doar pentru admini.' : 'Pagina e doar pentru operatori și admini.'}</p>
    <div className="btns"><Link className="btn btn-primary" href="/"><Icon id="i-map" />Mergi la hartă</Link></div></div></div>
);
