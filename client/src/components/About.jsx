// Public About the Developers page
const About = () => {
  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };

  return (
    <section style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={boxStyle}>
        <h1 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '6px' }}>About fit-web (FitPulse)</h1>
        <p style={{ fontSize: '13px', color: '#444' }}>
          fit-web is a full-stack MERN (MongoDB, Express, React, Node.js) fitness management web application.
          It allows members to calculate BMI, daily calorie targets, and step goals, save body measurement records,
          shop for training apparel with cart and invoice checkout, and find nearby gyms on a map.
        </p>
      </div>

      <div style={boxStyle}>
        <h2 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '10px' }}>About the Developers</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
          <div style={{ border: '1px solid #ddd', padding: '12px', background: '#fafafa' }}>
            <h3 style={{ fontWeight: 'bold' }}>Alwarith Al-Hadidi</h3>
            <p style={{ fontSize: '12px', color: '#555' }}>Primary Developer</p>
            <p style={{ fontSize: '12px', marginTop: '6px' }}>
              Registration & login, navigation bar, search & routing, Redux Toolkit state, fitness calculator & records,
              t-shirt store & checkout, database design, automated testing, containerization & deployment,
              this About page, and the report documentation.
            </p>
          </div>
          <div style={{ border: '1px solid #ddd', padding: '12px', background: '#fafafa' }}>
            <h3 style={{ fontWeight: 'bold' }}>Ali Al-Issa</h3>
            <p style={{ fontSize: '12px', color: '#555' }}>Secondary Developer</p>
            <p style={{ fontSize: '12px', marginTop: '6px' }}>
              Profile & password renewal, location-based service (Nearby Gyms), and the admin panel.
            </p>
          </div>
        </div>
      </div>

      <div style={boxStyle}>
        <h2 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '8px' }}>External References, Libraries & AI Tools</h2>
        <p style={{ fontSize: '13px', marginBottom: '6px' }}>
          <b>Core Libraries & Frameworks:</b> React, Redux Toolkit, React Router, Axios, Formik, Yup,
          React Icons, Express, Mongoose, bcrypt, and Vitest.
        </p>
        <p style={{ fontSize: '13px', marginBottom: '6px' }}>
          <b>External Services:</b> MongoDB Atlas (database hosting) and Google Maps Embed (nearby gyms map).
        </p>
        <p style={{ fontSize: '13px', marginBottom: '6px' }}>
          <b>AI Tools Used:</b>
        </p>
        <ul style={{ fontSize: '13px', marginBottom: '6px', paddingLeft: '20px', listStyle: 'disc' }}>
          <li><b>Claude</b> (Ali) — code review to find bugs, flaws and security vulnerabilities (e.g. input validation, admin permission checks, API route exposure) and to suggest fixes.</li>
          <li><b>Gemini</b> (Al Warith) — environment debugging (WSL 2/Docker networking), test script orchestration, and report structuring.</li>
          <li><b>Cursor</b> (Al Warith) — API route and schema scaffolding, component inspection, and code layout.</li>
        </ul>
        <p style={{ fontSize: '13px' }}>
          <b>Additional References:</b> Official documentation for React, Redux Toolkit, React Router, Express, Mongoose, Vite, and Vitest.
        </p>
      </div>
    </section>
  );
};

export default About;
