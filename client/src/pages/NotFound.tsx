import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-6xl font-extrabold text-main">404</p>
      <h1 className="mt-2 text-2xl">This page drifted out of the universe</h1>
      <p className="mt-2 text-muted">The link may be old or mistyped. Head back and keep exploring.</p>
      <div className="mt-6 flex justify-center gap-3"><Link to="/" className="btn btn-primary">Go home</Link><Link to="/anime" className="btn">Browse anime</Link></div>
    </div>
  );
}
