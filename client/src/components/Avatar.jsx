// Renders the user's circular profile image or first-letter fallback
const Avatar = ({ user, size = 32 }) => {
  const style = { width: size, height: size };

  if (user?.picture) {
    return (
      <img
        src={user.picture}
        alt={`${user.username}'s picture`}
        style={style}
        className="rounded-full object-cover shrink-0"
      />
    );
  }

  const letter = (user?.name || user?.username || '?').charAt(0).toUpperCase();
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

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR Avatar.jsx
  =============================================================================
  - client/src/components/Header.jsx      : Displays the logged-in user's avatar in the navbar.
  - client/src/components/Profile.jsx     : Displays the user's avatar in Account Overview.
  - client/src/components/admin/Users.jsx : Displays each registered user's avatar in the admin table.
*/
