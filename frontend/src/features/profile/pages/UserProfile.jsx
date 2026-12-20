import { useEffect, useState } from 'react';
import profileApi from '../api/profileApi'; // adjust to match your project structure
import './UserProfile.css';
import { useNavigate } from 'react-router-dom';

function getInitials(name) {
  if (!name) return '?';
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function EditIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M14.2 2.8a1.7 1.7 0 0 1 2.4 2.4L7.4 14.4l-3.2.8.8-3.2 9.2-9.2Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M7.5 17.5h-3a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1h3M13.5 14l3.5-4-3.5-4M17 10H7.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function UserProfile({ onLogout, onLogoutAll } = {}) {

  

  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [isEditing, setIsEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [actionPending, setActionPending] = useState(''); // '' | 'logout' | 'logoutAll'
  const [actionError, setActionError] = useState('');
  const navigate = useNavigate()

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        const respone = await profileApi.getProfileInfo();
        if (respone) {
        
          setProfile(respone.data);
          setStatus('ready');
        }
      } catch (err) {
        if (isMounted) setStatus('error');
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const startEditing = () => {
    setNameDraft(profile?.name);
    setSaveError('');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setSaveError('');
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!nameDraft.trim()) {
      setSaveError('Name cannot be empty.');
      return;
    }

    setSaving(true);
    setSaveError('');
    try {
      const updated = await profileApi.updateprofile({ name: nameDraft.trim() });
      setProfile((prev) => ({ ...prev, name: nameDraft.trim(), ...updated }));

      setIsEditing(false);
    } catch (err) {
      setSaveError('Could not save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

   const fallBackButton = ()=>{
    if(profile.role === 'super_admin'){
      navigate('/admin')
    }else if(profile.role === 'theatre_manager'){
      navigate('/manager')
    }else{
      navigate('/')
    }
   }


  const handleLogout = async () => {
    setActionError('');
    setActionPending('logout');
    try {
      await profileApi.logout();
      if (onLogout) onLogout();
      else {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('user'); 
      window.location.replace('/login'); }
    } catch (err) {
      setActionPending('');
      setActionError('Logout failed. Please try again.');
    }
  };

  const handleLogoutAll = async () => {
    const confirmed = window.confirm(
      'Log out of all devices? You will need to sign in again everywhere.'
    );
    if (!confirmed) return;

    setActionError('');
    setActionPending('logoutAll');
    try {
      await profileApi.logoutAll();
      if (onLogoutAll) onLogoutAll();
      else window.location.href = '/login';
    } catch (err) {
      setActionPending('');
      setActionError('Could not log out of all devices. Please try again.');
    }
    
  };

  if (status === 'loading') {
    return (
      <div className="profile-page">
        <div className="profile-card profile-card--loading">
          <div className="profile-spinner" aria-hidden="true" />
          <p>Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="profile-page">
        <div className="profile-card profile-card--error">
          <p>We couldn't load your profile. Please refresh the page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
     
  <button
    type="button"
    className="profile-back-btn"
    onClick={() =>fallBackButton()}
  >
    ← Back
  </button>
      <div className="profile-card">
        
        <div className="profile-banner">
          {!isEditing && (
            <button
              type="button"
              className="profile-edit-trigger"
              onClick={startEditing}
              aria-label="Edit profile"
            >
              <EditIcon />
            </button>
          )}
          <div className="profile-avatar">{getInitials(profile?.name)}</div>
        </div>

        <div className="profile-body">
          {isEditing ? (
            <form className="profile-form" onSubmit={saveProfile}>
              <label className="profile-field">
                <span>Name</span>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  autoFocus
                />
              </label>

              <label className="profile-field">
                <span>Email</span>
                <input type="email" value={profile?.email ?? ''} disabled />
              </label>

              {saveError && <p className="profile-error-text">{saveError}</p>}

              <div className="profile-form-actions">
                <button
                  type="button"
                  className="profile-btn profile-btn--ghost"
                  onClick={cancelEditing}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="profile-btn profile-btn--primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          ) : (
            <>
              <h1 className="profile-name">{profile?.name}</h1>

              <dl className="profile-details">
                <div className="profile-details__row">
                  <dt>Name</dt>
                  <dd>{profile?.name}</dd>
                </div>
                <div className="profile-details__row">
                  <dt>Email</dt>
                  <dd>{profile?.email}</dd>
                </div>
              </dl>

              <div className="profile-sessions">
                {actionError && <p className="profile-error-text">{actionError}</p>}
                <button
                  type="button"
                  className="profile-btn profile-btn--primary profile-btn--full"
                  onClick={handleLogout}
                  disabled={actionPending !== ''}
                >
                  <LogoutIcon />
                  {actionPending === 'logout' ? 'Logging out...' : 'Log out'}
                </button>
                <button
                  type="button"
                  className="profile-btn profile-btn--text"
                  onClick={handleLogoutAll}
                  disabled={actionPending !== ''}
                >
                  {actionPending === 'logoutAll' ? 'Logging out everywhere...' : 'Log out of all devices'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default UserProfile;