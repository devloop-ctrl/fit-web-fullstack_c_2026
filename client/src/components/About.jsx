import { Link } from 'react-router-dom';
import { FaBolt, FaUsers, FaBook } from 'react-icons/fa';

// _________
// ABOUT PAGE (Public pre-login overview, developers, and references)
// _________
const About = () => (
  <section className="space-y-6 max-w-4xl mx-auto py-4">
    {/* [SECTION: Project Overview] */}
    <div className="flat-box p-6 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-slate-900 text-white rounded-lg flex items-center justify-center text-lg">
          <FaBolt />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">About fit-web (FitPulse)</h1>
          <p className="text-xs text-slate-500">Full-Stack MERN Health &amp; Fitness Platform</p>
        </div>
      </div>

      <p className="text-sm text-slate-700 leading-relaxed">
        fit-web is a full-stack MERN (MongoDB, Express, React, Node.js) fitness management web application.
        It allows members to calculate BMI, daily calorie targets, and step goals, save body measurement records,
        browse structured workout routines, shop for training apparel with cart and invoice checkout, and
        optionally share their location and country on their profile. Administrators can manage workouts,
        t-shirt inventory, and measurement records while viewing user accounts and customer invoices.
      </p>

      {/* [LINKS: Sign In & Create Account] */}
      <div className="pt-2 flex flex-wrap gap-2">
        <Link to="/login" className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn">
          Sign In
        </Link>
        <Link to="/register" className="px-4 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold flat-btn">
          Create Account
        </Link>
      </div>
    </div>

    {/* [SECTION: About the Developers] */}
    <div className="flat-box p-6 space-y-4">
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <FaUsers className="text-slate-700" />
        <h2 className="text-base font-bold text-slate-900">About the Developers</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 bg-slate-50 border border-slate-200 rounded">
          <h3 className="text-sm font-bold text-slate-900">Alwarith</h3>
          <p className="text-xs font-semibold text-slate-600 mt-0.5">Primary Developer</p>
          <p className="text-xs text-slate-500 mt-2">
            Responsible for core full-stack architecture, backend APIs, database modeling, and primary frontend features.
          </p>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded">
          <h3 className="text-sm font-bold text-slate-900">Ali Issa</h3>
          <p className="text-xs font-semibold text-slate-600 mt-0.5">Secondary Developer</p>
          <p className="text-xs text-slate-500 mt-2">
            Responsible for UI components, testing, documentation, and supporting feature implementation.
          </p>
        </div>
      </div>
    </div>

    {/* [SECTION: External References, Libraries & AI Tools] */}
    <div className="flat-box p-6 space-y-3">
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <FaBook className="text-slate-700" />
        <h2 className="text-base font-bold text-slate-900">External References, Libraries &amp; AI Tools</h2>
      </div>

      <div className="space-y-2 text-xs text-slate-700">
        <p>
          <b>Core Libraries &amp; Frameworks:</b> React, Redux Toolkit, React Router, Axios, Formik, Yup,
          Tailwind CSS, React Icons, Express, Mongoose, bcrypt, and Vitest.
        </p>
        <p>
          <b>External Services:</b> MongoDB Atlas (database hosting), Google Maps Embed (optional map display),
          and OpenStreetMap Nominatim (optional country detection).
        </p>
        <p>
          <b>AI Tools Used:</b> Gemini, Claude, and Cursor — used for code refactoring, debugging, and unit test scaffolding.
        </p>
        <p>
          <b>Additional References:</b> Official documentation for React, Redux Toolkit, React Router, Express, Mongoose, Bootstrap, Tailwind CSS, Vite, and Vitest.
        </p>
      </div>
    </div>
  </section>
);

export default About;
