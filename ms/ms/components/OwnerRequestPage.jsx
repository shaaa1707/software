import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useNavigate } from 'react-router-dom';
import { useToast } from './Toast';

const gold = "#fbbf24";
const goldDark = "#d97706";

export default function OwnerRequestPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    phoneNumber: '',
    email: '',
    companyName: '',
    username: '',
    password: ''
  });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== confirmPassword) {
      showToast("Passwords do not match!", "error");
      return;
    }

    setIsLoading(true);
    try {
      await addDoc(collection(db, "ownerRequests"), {
        ...formData,
        email: formData.email.trim().toLowerCase(),
        status: "pending",
        createdAt: serverTimestamp()
      });

      setIsSubmitted(true);
      showToast("Request submitted successfully!", "success");
    } catch (err) {
      console.error("Submission error:", err);
      showToast(err.message || "Failed to submit request.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div style={styles.container}>
        <div style={styles.card} className="scale-in">
          <div style={{ fontSize: 64, marginBottom: 24 }}>⏳</div>
          <h2 style={{ color: gold, marginBottom: 16 }}>Application Received!</h2>
          <p style={{ color: '#aaa', lineHeight: 1.6, marginBottom: 32 }}>
            Your request to join as an **Owner** has been submitted to the Super Admin. 
            Once approved, you will be able to log in with your email and password.
          </p>
          <button style={styles.button} onClick={() => navigate('/login')}>
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card} className="scale-in">
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>👑</div>
          <h1 style={{ color: gold, fontSize: 24, fontWeight: 900, marginBottom: 8 }}>Owner Registration</h1>
          <p style={{ color: '#64748b', fontSize: 13 }}>Submit your application for system ownership.</p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Full Name</label>
            <input 
              required 
              style={styles.input} 
              name="name" 
              value={formData.name} 
              onChange={handleChange} 
              placeholder="e.g. John Doe" 
            />
          </div>

          <div style={styles.row}>
            <div style={{...styles.inputGroup, flex: 1}}>
              <label style={styles.label}>Email Address</label>
              <input 
                required 
                type="email" 
                style={styles.input} 
                name="email" 
                value={formData.email} 
                onChange={handleChange} 
                placeholder="john@example.com" 
              />
            </div>
            <div style={{...styles.inputGroup, flex: 1}}>
              <label style={styles.label}>Phone Number</label>
              <input 
                required 
                style={styles.input} 
                name="phoneNumber" 
                value={formData.phoneNumber} 
                onChange={handleChange} 
                placeholder="+91 ..." 
              />
            </div>
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Company/Business Name</label>
            <input 
              required 
              style={styles.input} 
              name="companyName" 
              value={formData.companyName} 
              onChange={handleChange} 
              placeholder="QMEX Solutions" 
            />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Choose Username</label>
            <input 
              required 
              style={styles.input} 
              name="username" 
              value={formData.username} 
              onChange={handleChange} 
              placeholder="johndoe88" 
            />
          </div>

          <div style={styles.row}>
            <div style={{...styles.inputGroup, flex: 1}}>
              <label style={styles.label}>Password</label>
              <input 
                required 
                type="password" 
                style={styles.input} 
                name="password" 
                value={formData.password} 
                onChange={handleChange} 
                placeholder="Min 6 characters" 
                minLength={6}
              />
            </div>
            <div style={{...styles.inputGroup, flex: 1}}>
              <label style={styles.label}>Confirm Password</label>
              <input 
                required 
                type="password" 
                style={styles.input} 
                name="confirmPassword" 
                value={confirmPassword} 
                onChange={(e) => setConfirmPassword(e.target.value)} 
                placeholder="Repeat password" 
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isLoading} 
            style={{...styles.button, marginTop: 12}}
          >
            {isLoading ? 'Submitting...' : 'Submit Application ❯'}
          </button>
          
          <button 
            type="button" 
            style={styles.linkButton} 
            onClick={() => navigate('/owner-login')}
          >
            Already an owner? Log in
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#020617',
    padding: 20,
    fontFamily: 'Inter, sans-serif'
  },
  card: {
    width: '100%',
    maxWidth: 500,
    background: '#0f172a',
    borderRadius: 24,
    padding: 40,
    border: `1px solid ${gold}22`,
    boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8
  },
  row: {
    display: 'flex',
    gap: 16,
    flexWrap: 'wrap'
  },
  label: {
    fontSize: 12,
    fontWeight: 700,
    color: '#64748b',
    marginLeft: 4
  },
  input: {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: 12,
    padding: '12px 16px',
    color: '#f1f5f9',
    fontSize: 14,
    outline: 'none',
    transition: 'all 0.2s',
  },
  button: {
    background: `linear-gradient(135deg, ${gold}, ${goldDark})`,
    color: '#000',
    border: 'none',
    borderRadius: 12,
    padding: '14px',
    fontSize: 14,
    fontWeight: 800,
    cursor: 'pointer',
    transition: 'all 0.2s',
    boxShadow: `0 4px 15px ${gold}44`,
  },
  linkButton: {
    background: 'none',
    border: 'none',
    color: '#64748b',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: 8
  }
};
