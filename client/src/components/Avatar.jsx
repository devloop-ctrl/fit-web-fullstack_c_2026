// ============================================================
// Avatar: the user's profile picture in a circle,
// or the first letter of their name when they have no picture
// (FitPulse's version of the lecturer's Avatar component)
// ============================================================

const Avatar = ({ user, size = 32 }) => {
  const style = { width: size, height: size };

  if (user.picture) {
    return <img src={user.picture} alt={`${user.username}'s picture`} style={style} className="rounded-full object-cover shrink-0" />;
  }

  const letter = (user.name || user.username || '?').charAt(0).toUpperCase();
  return (
    <span
      style={{ ...style, fontSize: size * 0.45 }}
      className="rounded-full bg-slate-300 text-slate-700 font-bold inline-flex items-center justify-center shrink-0 select-none"
    >
      {letter}
    </span>
  );
};

export default Avatar;
