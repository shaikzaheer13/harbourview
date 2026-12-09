import { initials } from '../utils/format';

export default function Avatar({ name, src, size = 64 }) {
  const style = { width: size, height: size, fontSize: size * 0.36 };
  if (src) return <img className="avatar" style={style} src={src} alt={name} />;
  return <div className="avatar avatar-initials" style={style} aria-label={name}>{initials(name)}</div>;
}
