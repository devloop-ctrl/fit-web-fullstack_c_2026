// Renders the user's first-letter avatar circle
const Avatar = ({ user, size = 32 }) => {
  const letter = (user?.name || user?.username || '?').charAt(0).toUpperCase();
  return (
    <span
      style={{ width: size, height: size, fontSize: size * 0.45 }}
      className="rounded-full bg-slate-300 text-slate-700 font-bold inline-flex items-center justify-center shrink-0 select-none"
    >
      {letter}
    </span>
  );
};

export default Avatar;
