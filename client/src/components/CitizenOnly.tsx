// "Ca să … folosește contul tău de cetățean." (shared.js → citizenOnlyView): a Cetățean view (DS-003, DS-009) opened by an Operator or Admin (D-022).
// Its title is the page's one <h1>.
import { Link } from '../router';
import { Icon } from './Icon';

export const CitizenOnly = ({ title, admin }: { title: string; admin: boolean }) => (
  <div className="noaccess"><div className="msg msg-empty" role="status"><span className="ico"><Icon id="i-user" size="lg" /></span>
    <h1 className="msg-title">{title}</h1>
    <p className="muted">Contul de {admin ? 'admin' : 'operator'} e pentru triaj{admin ? ' și administrare' : ''}. Pentru raportare, vot și urmărire folosești un cont separat de cetățean, pe altă adresă de email.</p>
    <div className="btns"><Link className="btn btn-primary" href="/"><Icon id="i-map" />Mergi la hartă</Link></div></div></div>
);
