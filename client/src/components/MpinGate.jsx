import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { needsMpinGate } from '../utils/permissions';
import MpinModal from './MpinModal';

export default function MpinGate({ children, exempt = false }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [verified, setVerified] = useState(false);
  const [currentPath, setCurrentPath] = useState(location.pathname);

  // Reset verification when path changes
  useEffect(() => {
    if (location.pathname !== currentPath) {
      setVerified(false);
      setCurrentPath(location.pathname);
    }
  }, [location.pathname, currentPath]);

  // Skip gate for non-MPIN roles or exempt pages
  if (!user || !needsMpinGate(user.role) || exempt) {
    return children;
  }

  // User needs MPIN but hasn't set one — show content anyway (admin should set it)
  if (!user.hasMpin) {
    return children;
  }

  if (verified) {
    return children;
  }

  return (
    <div className="relative w-full h-full min-h-[60vh]">
      <div className="absolute inset-0 blur-sm opacity-30 pointer-events-none overflow-hidden">
        {children}
      </div>
      <MpinModal
        isOpen={true}
        onSuccess={() => setVerified(true)}
        onCancel={() => navigate(-1)}
        title="Enter MPIN"
      />
    </div>
  );
}
