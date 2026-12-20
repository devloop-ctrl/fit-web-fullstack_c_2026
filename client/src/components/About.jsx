// Public About the Developers page
const About = () => {
  return (
    <section className="page-medium">
      <div className="section">
        <h1 className="page-title">About fit-web (FitPulse)</h1>
        <p>
          fit-web is a full-stack MERN (MongoDB, Express, React, Node.js) fitness management web application.
          It allows members to calculate BMI, daily calorie targets, and step goals, save body measurement records,
          shop for training apparel with cart and invoice checkout, and find nearby gyms on a map.
        </p>
      </div>

      <div className="section">
        <h2 className="section-title">About the Developers</h2>
        <div className="grid-2">
          <div className="card-soft">
            <h3>Alwarith</h3>
            <p className="muted-text">Primary Developer</p>
            <p>
              Responsible for core full-stack architecture, backend APIs, database modeling, and primary frontend features.
            </p>
          </div>
          <div className="card-soft">
            <h3>Ali Issa</h3>
            <p className="muted-text">Secondary Developer</p>
            <p>
              Responsible for UI components, testing, documentation, and supporting feature implementation.
            </p>
          </div>
        </div>
      </div>

      <div className="section">
        <h2 className="section-title">External References, Libraries & AI Tools</h2>
        <p>
          <b>Core Libraries & Frameworks:</b> React, Redux Toolkit, React Router, Axios, Formik, Yup,
          React Icons, Express, Mongoose, bcrypt, and Vitest.
        </p>
        <p>
          <b>External Services:</b> MongoDB Atlas (database hosting) and Google Maps Embed (nearby gyms map).
        </p>
        <p>
          <b>AI Tools Used:</b> Gemini, Claude, and Cursor — used for code refactoring, debugging, and unit test scaffolding.
        </p>
        <p>
          <b>Additional References:</b> Official documentation for React, Redux Toolkit, React Router, Express, Mongoose, Vite, and Vitest.
        </p>
      </div>
    </section>
  );
};

export default About;
