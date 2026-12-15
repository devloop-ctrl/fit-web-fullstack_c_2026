// ============================================================
// ErrorBox: red box that shows an error message from the server
// (FitPulse's version of the lecturer's reactstrap <Alert color="danger">)
// ============================================================
import { FaExclamationCircle } from 'react-icons/fa';

const ErrorBox = ({ message }) => (
  <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded flex items-center gap-2">
    <FaExclamationCircle className="text-red-500 shrink-0" />
    <span>{message}</span>
  </div>
);

export default ErrorBox;
