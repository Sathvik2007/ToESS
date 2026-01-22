import React, { useState, useEffect } from 'react';
import { FileText, Search, Upload, User, LogOut, Menu, X, CheckCircle, Clock, XCircle, Mail, Phone, MapPin, BookOpen, Users, Award, Info } from 'lucide-react';
import { signIn, signUp, signOutUser, onAuthStateChange, USER_ROLES } from './services/authService';
import { createSubmission, getSubmissions, getAuthorSubmissions, searchSubmissions, SUBMISSION_STATUS } from './services/submissionService';
import { getReviewStats, getSubmissionReviews } from './services/reviewService';

export default function ToESSPortal() {
  const [activeTab, setActiveTab] = useState('home');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState('user');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [reviewStats, setReviewStats] = useState({});
  const [loading, setLoading] = useState(false);
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [showSignupForm, setShowSignupForm] = useState(false);
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [signupData, setSignupData] = useState({ 
    name: '', 
    email: '', 
    password: '', 
    role: 'author',
    institution: '' 
  });
  
  const [papers, setPapers] = useState([
    {
      id: 1,
      title: "Machine Learning Approaches for Climate Change Prediction",
      authors: "Dr. Sarah Johnson, Dr. Michael Chen",
      abstract: "This paper explores novel machine learning techniques for predicting climate patterns using evolutionary algorithms and smart system integration.",
      keywords: ["Machine Learning", "Climate Change", "Evolutionary Algorithms"],
      submittedDate: "2025-09-15",
      status: "approved",
      category: "Computer Science"
    },
    {
      id: 2,
      title: "Quantum Computing: A New Era in Cryptography",
      authors: "Prof. David Miller",
      abstract: "An examination of quantum computing's impact on modern cryptographic systems through evolutionary smart systems.",
      keywords: ["Quantum Computing", "Cryptography", "Security"],
      submittedDate: "2025-09-20",
      status: "approved",
      category: "Computer Science"
    }
  ]);

  const [submissionForm, setSubmissionForm] = useState({
    correspondingAuthor: '',
    email: '',
    title: '',
    mobile: '',
    country: '',
    address: '',
    message: '',
    file: null
  });

  // Helper function to extract keywords from abstract
  const extractKeywords = (text) => {
    if (!text) return [];
    
    // Common words to exclude
    const stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 
      'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
      'this', 'that', 'these', 'those', 'it', 'its', 'they', 'them', 'their',
      'has', 'have', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
      'should', 'may', 'might', 'must', 'can', 'about', 'above', 'below',
      'between', 'through', 'during', 'before', 'after', 'under', 'over'
    ]);
    
    // Extract words and filter
    const words = text.toLowerCase().split(/\s+/);
    const keywords = words
      .map(word => word.replace(/[^\w]/g, ''))
      .filter(word => 
        word.length > 3 && 
        !stopWords.has(word) &&
        /^[a-z]+$/.test(word)
      );
    
    // Return unique keywords, limit to 5
    return [...new Set(keywords)].slice(0, 5);
  };

  // Pre-fill author data when user is logged in and on submission tab
  useEffect(() => {
    if (currentUser && activeTab === 'submission') {
      setSubmissionForm(prev => ({
        ...prev,
        email: currentUser.email || prev.email,
        correspondingAuthor: currentUser.displayName || prev.correspondingAuthor
      }));
    }
  }, [currentUser, activeTab]);

  // Firebase authentication setup
  useEffect(() => {
    const unsubscribe = onAuthStateChange((user) => {
      if (user) {
        setCurrentUser(user.user);
        setUserRole(user.role);
        setIsLoggedIn(true);
        loadUserData(user.role, user.user.uid);
      } else {
        setCurrentUser(null);
        setUserRole('user');
        setIsLoggedIn(false);
        setSubmissions([]);
        setReviewStats({});
      }
    });

    return () => unsubscribe();
  }, []);

  // Load user-specific data
  const loadUserData = async (role, userId) => {
    setLoading(true);
    try {
      if (role === USER_ROLES.AUTHOR) {
        const authorSubmissions = await getAuthorSubmissions(userId);
        setSubmissions(authorSubmissions);
      } else if (role === USER_ROLES.EDITOR || role === USER_ROLES.ADMIN) {
        const allSubmissions = await getSubmissions();
        setSubmissions(allSubmissions);
        const stats = await getReviewStats();
        setReviewStats(stats);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle login form submission
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await signIn(loginData.email, loginData.password);
      setCurrentUser(result.user);
      setUserRole(result.role);
      setIsLoggedIn(true);
      setShowLoginForm(false);
      setLoginData({ email: '', password: '' });
    } catch (error) {
      alert('Login failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle signup form submission
  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await signUp(signupData.email, signupData.password, {
        name: signupData.name,
        role: signupData.role,
        institution: signupData.institution
      });
      setCurrentUser(result.user);
      setUserRole(result.role);
      setIsLoggedIn(true);
      setShowSignupForm(false);
      setSignupData({ name: '', email: '', password: '', role: 'author', institution: '' });
    } catch (error) {
      alert('Signup failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOutUser();
      setIsLoggedIn(false);
      setUserRole('user');
      setCurrentUser(null);
      setActiveTab('home');
    } catch (error) {
      alert('Logout failed: ' + error.message);
    }
  };

  // Handle manuscript submission
  const handleSubmission = async () => {
    console.log('🎯 Starting submission process...');
    
    if (!submissionForm.correspondingAuthor || !submissionForm.email || !submissionForm.title) {
      alert('Please fill in all required fields');
      return;
    }
    
    if (!submissionForm.file) {
      alert('Please upload a manuscript file');
      return;
    }
    
    setLoading(true);
    
    try {
      const submissionData = {
        title: submissionForm.title,
        correspondingAuthor: submissionForm.correspondingAuthor,
        email: submissionForm.email,
        mobile: submissionForm.mobile,
        country: submissionForm.country,
        address: submissionForm.address,
        message: submissionForm.message,
        authorId: currentUser.uid,
        authorName: currentUser.displayName || submissionForm.correspondingAuthor,
        authorEmail: currentUser.email,
        authors: submissionForm.correspondingAuthor,
        abstract: submissionForm.message,
        keywords: extractKeywords(submissionForm.message),
        category: 'Computer Science'
      };
      
      console.log('📤 Submitting with file metadata...');
      const result = await createSubmission(submissionData, submissionForm.file);
      
      alert(`Submission received!\n\nManuscript ID: ${result.manuscriptId}\n\nNote: File metadata saved. Actual file storage requires plan upgrade.`);
      
      // Reset form
      setSubmissionForm({
        correspondingAuthor: '',
        email: '',
        title: '',
        mobile: '',
        country: '',
        address: '',
        message: '',
        file: null
      });
      
      // Reload submissions
      await loadUserData(userRole, currentUser.uid);
      
    } catch (error) {
      console.error('Submission error:', error);
      alert('Submission failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredPapers = papers.filter(paper =>
    paper.status === 'approved' &&
    (paper.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
     paper.authors.toLowerCase().includes(searchTerm.toLowerCase()) ||
     paper.keywords.some(k => k.toLowerCase().includes(searchTerm.toLowerCase())))
  );

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-white">
        {/* Trust Bar */}
        <div className="bg-gradient-to-r from-indigo-900 to-blue-900 text-white py-2">
          <div className="container mx-auto px-4">
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4" />
                <span>Peer-Reviewed Journal</span>
              </div>
              <div className="flex items-center space-x-2">
                <Award className="w-4 h-4" />
                <span>International Publication</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4" />
                <span>Expert Editorial Board</span>
              </div>
            </div>
          </div>
        </div>

        {/* Header */}
        <header className="border-b border-gray-200 bg-white sticky top-0 z-50 shadow-sm">
          <div className="container mx-auto px-4 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-indigo-600 to-blue-600 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">ToESS</h1>
                  <p className="text-sm text-gray-600">Transactions on Evolutionary Smart Systems</p>
                </div>
              </div>
              <div className="hidden md:block">
                <p className="text-sm text-gray-600">ISSN (Online): XXXX-XXXX</p>
                <p className="text-sm font-semibold text-indigo-600">Impact Factor: Under Review</p>
              </div>
            </div>
          </div>
        </header>

        <div className="container mx-auto px-4 py-12">
          <div className="max-w-6xl mx-auto">
            {/* Hero Section */}
            <div className="text-center mb-16">
              <div className="inline-block bg-indigo-100 text-indigo-800 px-4 py-2 rounded-full text-sm font-semibold mb-6">
                A Scholarly, Peer-Reviewed International Publication
              </div>
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 leading-tight">
                Advancing Research in<br />Evolutionary Smart Systems
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
                A premier platform dedicated to publishing cutting-edge research at the intersection of evolutionary computation and intelligent systems technology.
              </p>
            </div>

            {/* Trust Indicators */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-16">
              <div className="bg-white border border-gray-200 rounded-xl p-6 text-center shadow-sm hover:shadow-md transition">
                <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-6 h-6 text-indigo-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">Rigorous Review</h3>
                <p className="text-sm text-gray-600">Double-blind peer review by international experts</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-6 text-center shadow-sm hover:shadow-md transition">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Award className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">Open Access</h3>
                <p className="text-sm text-gray-600">Globally accessible research with DOI assignment</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-6 text-center shadow-sm hover:shadow-md transition">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Clock className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">Fast Review</h3>
                <p className="text-sm text-gray-600">Initial decision within 21 days of submission</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-6 text-center shadow-sm hover:shadow-md transition">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">Expert Board</h3>
                <p className="text-sm text-gray-600">Distinguished international editorial committee</p>
              </div>
            </div>

            {/* Main Login Card */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden mb-12">
              <div className="md:flex">
                <div className="md:w-1/2 p-12 bg-gradient-to-br from-indigo-50 to-blue-50">
                  <h3 className="text-2xl font-bold text-gray-900 mb-4">Welcome to ToESS</h3>
                  <p className="text-gray-700 mb-6 leading-relaxed">
                    Transaction on Evolutionary Smart Systems (ToESS) is dedicated to advancing knowledge in evolutionary algorithms, adaptive systems, and intelligent computing. We provide a trusted platform for researchers worldwide to publish high-quality, impactful research.
                  </p>
                  <div className="space-y-3">
                    <div className="flex items-start space-x-3">
                      <CheckCircle className="w-5 h-5 text-indigo-600 mt-0.5" />
                      <p className="text-sm text-gray-700">Compliant with COPE ethical standards</p>
                    </div>
                    <div className="flex items-start space-x-3">
                      <CheckCircle className="w-5 h-5 text-indigo-600 mt-0.5" />
                      <p className="text-sm text-gray-700">Indexed and archived for maximum visibility</p>
                    </div>
                    <div className="flex items-start space-x-3">
                      <CheckCircle className="w-5 h-5 text-indigo-600 mt-0.5" />
                      <p className="text-sm text-gray-700">Transparent and efficient review process</p>
                    </div>
                  </div>
                </div>
                <div className="md:w-1/2 p-12">
                  <h3 className="text-xl font-bold text-gray-900 mb-6">Access Portal</h3>
                  
                  {!showLoginForm && !showSignupForm && (
                    <div className="space-y-4">
                      <button
                        onClick={() => setShowLoginForm(true)}
                        className="w-full bg-indigo-600 text-white py-4 px-6 rounded-xl hover:bg-indigo-700 transition font-semibold text-lg flex items-center justify-center space-x-3 shadow-md hover:shadow-lg"
                      >
                        <User className="w-6 h-6" />
                        <span>Login</span>
                      </button>
                      <button
                        onClick={() => setShowSignupForm(true)}
                        className="w-full bg-gray-800 text-white py-4 px-6 rounded-xl hover:bg-gray-900 transition font-semibold text-lg flex items-center justify-center space-x-3 shadow-md hover:shadow-lg"
                      >
                        <Award className="w-6 h-6" />
                        <span>Create Account</span>
                      </button>
                    </div>
                  )}

                  {showLoginForm && (
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                        <input
                          type="email"
                          required
                          value={loginData.email}
                          onChange={(e) => setLoginData({...loginData, email: e.target.value})}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                          placeholder="your@email.com"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                        <input
                          type="password"
                          required
                          value={loginData.password}
                          onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                          placeholder="Password"
                        />
                      </div>
                      <div className="flex space-x-3">
                        <button
                          type="submit"
                          disabled={loading}
                          className="flex-1 bg-indigo-600 text-white py-3 px-6 rounded-lg hover:bg-indigo-700 transition font-semibold disabled:opacity-50"
                        >
                          {loading ? 'Logging in...' : 'Login'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowLoginForm(false)}
                          className="px-6 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {showSignupForm && (
                    <form onSubmit={handleSignupSubmit} className="space-y-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
                        <input
                          type="text"
                          required
                          value={signupData.name}
                          onChange={(e) => setSignupData({...signupData, name: e.target.value})}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                          placeholder="Dr. John Smith"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                        <input
                          type="email"
                          required
                          value={signupData.email}
                          onChange={(e) => setSignupData({...signupData, email: e.target.value})}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                          placeholder="your@email.com"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                        <input
                          type="password"
                          required
                          value={signupData.password}
                          onChange={(e) => setSignupData({...signupData, password: e.target.value})}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                          placeholder="Password"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Role</label>
                        <select
                          value={signupData.role}
                          onChange={(e) => setSignupData({...signupData, role: e.target.value})}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        >
                          <option value="author">Author</option>
                          <option value="editor">Editor</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Institution</label>
                        <input
                          type="text"
                          value={signupData.institution}
                          onChange={(e) => setSignupData({...signupData, institution: e.target.value})}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                          placeholder="University Name"
                        />
                      </div>
                      <div className="flex space-x-3">
                        <button
                          type="submit"
                          disabled={loading}
                          className="flex-1 bg-indigo-600 text-white py-3 px-6 rounded-lg hover:bg-indigo-700 transition font-semibold disabled:opacity-50"
                        >
                          {loading ? 'Creating Account...' : 'Create Account'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowSignupForm(false)}
                          className="px-6 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="mt-8 pt-8 border-t border-gray-200">
                    <p className="text-sm text-gray-600 text-center">
                      {!showLoginForm && !showSignupForm && "First time submitting? Create an account to get started."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Editorial Board */}
            <div className="bg-gradient-to-r from-gray-50 to-indigo-50 rounded-2xl p-8 border border-gray-200">
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Editorial Leadership</h3>
                <p className="text-gray-600">Guided by distinguished experts in the field</p>
              </div>
              <div className="max-w-2xl mx-auto">
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                      DR
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-gray-900">Dr. Karthick Raghunath</h4>
                      <p className="text-gray-600">Editor-in-Chief</p>
                      <p className="text-sm text-gray-500 mt-1">Leading expert in Evolutionary Computing and Smart Systems</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="bg-gray-900 text-white py-12 mt-16">
          <div className="container mx-auto px-4">
            <div className="max-w-6xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                <div>
                  <h3 className="text-lg font-bold mb-4">About ToESS</h3>
                  <p className="text-gray-400 text-sm">
                    A peer-reviewed international journal dedicated to advancing research in evolutionary computation and smart systems.
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-bold mb-4">Quick Links</h3>
                  <ul className="space-y-2 text-sm">
                    <li><a href="#" className="text-gray-400 hover:text-white">Author Guidelines</a></li>
                    <li><a href="#" className="text-gray-400 hover:text-white">Submission Process</a></li>
                    <li><a href="#" className="text-gray-400 hover:text-white">Review Policy</a></li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-lg font-bold mb-4">Contact</h3>
                  <p className="text-gray-400 text-sm">Email: info@toess.org</p>
                  <p className="text-gray-400 text-sm mt-2">Bangalore, Karnataka, India</p>
                </div>
              </div>
              <div className="border-t border-gray-800 pt-8 text-center">
                <p className="text-sm text-gray-500">© 2024 ToESS. All rights reserved. Published in accordance with COPE guidelines.</p>
              </div>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white text-gray-900 shadow-md sticky top-0 z-50 border-b border-gray-200">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-blue-600 rounded-lg flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">ToESS</h1>
                <p className="text-xs text-gray-600">Evolutionary Smart Systems</p>
              </div>
            </div>
            
            <div className="hidden md:flex items-center space-x-6">
              <div className="text-right">
                <div className="flex items-center space-x-2 text-sm">
                  <User className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold">{userRole === 'admin' ? 'Editorial Panel' : 'Author Portal'}</span>
                </div>
                <p className="text-xs text-gray-500">Logged in</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg transition border border-gray-300"
              >
                <LogOut className="w-4 h-4" />
                <span className="font-medium">Logout</span>
              </button>
            </div>

            <button onClick={() => setShowMobileMenu(!showMobileMenu)} className="md:hidden">
              {showMobileMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {/* Navigation */}
          <nav className="border-t border-gray-200 py-3">
            <div className="flex space-x-1 overflow-x-auto">
              {userRole === 'admin' ? (
                // Editorial navigation
                ['home', 'submissions', 'reviews', 'reports', 'settings'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`py-2 px-6 whitespace-nowrap transition rounded-lg font-medium ${
                      activeTab === tab
                        ? 'bg-indigo-600 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))
              ) : (
                // Author navigation
                ['home', 'scope', 'archives', 'guidelines', 'submission', 'contact'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`py-2 px-6 whitespace-nowrap transition rounded-lg font-medium ${
                      activeTab === tab
                        ? 'bg-indigo-600 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))
              )}
            </div>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {activeTab === 'home' && (
          <div className="max-w-5xl mx-auto">
            {/* Role-specific Stats Bar */}
            {userRole === 'admin' ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="text-3xl font-bold text-red-600 mb-2">12</div>
                  <div className="text-sm text-gray-600">Pending Reviews</div>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="text-3xl font-bold text-yellow-600 mb-2">8</div>
                  <div className="text-sm text-gray-600">Under Review</div>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="text-3xl font-bold text-green-600 mb-2">24</div>
                  <div className="text-sm text-gray-600">Approved This Month</div>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="text-3xl font-bold text-blue-600 mb-2">156</div>
                  <div className="text-sm text-gray-600">Total Submissions</div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="text-3xl font-bold text-indigo-600 mb-2">21</div>
                  <div className="text-sm text-gray-600">Days Review Time</div>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="text-3xl font-bold text-green-600 mb-2">100%</div>
                  <div className="text-sm text-gray-600">Open Access</div>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="text-3xl font-bold text-blue-600 mb-2">DOI</div>
                  <div className="text-sm text-gray-600">For All Articles</div>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="text-3xl font-bold text-purple-600 mb-2">COPE</div>
                  <div className="text-sm text-gray-600">Ethics Compliant</div>
                </div>
              </div>
            )}

            {userRole === 'admin' ? (
              <div className="bg-white rounded-xl shadow-sm p-10 mb-8 border border-gray-200">
                <h2 className="text-3xl font-bold text-gray-900 mb-6">Editorial Dashboard</h2>
                <div className="space-y-6">
                  <div className="bg-red-50 border-l-4 border-red-600 p-6 rounded-r-lg">
                    <h3 className="font-bold text-red-900 mb-2 flex items-center">
                      <Clock className="w-5 h-5 mr-2" />
                      Urgent Actions Required
                    </h3>
                    <p className="text-red-800">12 manuscripts are awaiting your review decision. Please prioritize these submissions.</p>
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                      <h3 className="font-bold text-blue-900 mb-3">Recent Submissions</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center p-3 bg-white rounded border">
                          <span className="text-sm font-medium">TOESS-2024-001</span>
                          <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Under Review</span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white rounded border">
                          <span className="text-sm font-medium">TOESS-2024-002</span>
                          <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Pending</span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white rounded border">
                          <span className="text-sm font-medium">TOESS-2024-003</span>
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Approved</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                      <h3 className="font-bold text-green-900 mb-3">Quick Actions</h3>
                      <div className="space-y-3">
                        <button className="w-full bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 transition text-sm">
                          Review Pending Submissions
                        </button>
                        <button className="w-full bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition text-sm">
                          Assign Reviewers
                        </button>
                        <button className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition text-sm">
                          Generate Reports
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm p-10 mb-8 border border-gray-200">
                <h2 className="text-3xl font-bold text-gray-900 mb-6">Author Dashboard</h2>
                <div className="space-y-6">
                  <div className="bg-indigo-50 border-l-4 border-indigo-600 p-6 rounded-r-lg">
                    <h3 className="font-bold text-gray-900 mb-2">Welcome to Your Author Portal</h3>
                    <p className="text-gray-700">
                      Track your submissions, view review status, and access resources to help you publish with ToESS.
                    </p>
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                      <h3 className="font-bold text-blue-900 mb-3">My Submissions</h3>
                      <div className="space-y-3">
                        {submissions.length > 0 ? (
                          submissions.map((submission) => (
                            <div key={submission.id} className="flex justify-between items-center p-3 bg-white rounded border">
                              <div>
                                <span className="text-sm font-medium block">{submission.manuscriptId}</span>
                                <span className="text-xs text-gray-600">{submission.title}</span>
                              </div>
                              <span className={`text-xs px-2 py-1 rounded ${
                                submission.status === 'submitted' ? 'bg-yellow-100 text-yellow-800' :
                                submission.status === 'under_review' ? 'bg-blue-100 text-blue-800' :
                                submission.status === 'accepted' ? 'bg-green-100 text-green-800' :
                                submission.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {submission.status?.replace('_', ' ') || 'Submitted'}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-4">
                            <p className="text-gray-500 text-sm">No submissions yet</p>
                            <button 
                              onClick={() => setActiveTab('submission')}
                              className="text-indigo-600 hover:text-indigo-800 text-sm mt-2"
                            >
                              Submit your first manuscript
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                      <h3 className="font-bold text-green-900 mb-3">Quick Actions</h3>
                      <div className="space-y-3">
                        <button 
                          onClick={() => setActiveTab('submission')}
                          className="w-full bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 transition text-sm"
                        >
                          Submit New Manuscript
                        </button>
                        <button 
                          onClick={() => setActiveTab('guidelines')}
                          className="w-full bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition text-sm"
                        >
                          View Submission Guidelines
                        </button>
                        <button className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition text-sm">
                          Download Templates
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl shadow-lg p-10 text-center">
              <h3 className="text-3xl font-bold mb-4">Submit Your Manuscript</h3>
              <p className="text-lg mb-8 opacity-90">Join our community of leading researchers in evolutionary smart systems</p>
              <button
                onClick={() => setActiveTab('submission')}
                className="bg-white text-indigo-600 px-10 py-4 rounded-lg font-semibold hover:bg-gray-100 transition text-lg shadow-md inline-flex items-center space-x-2"
              >
                <Upload className="w-5 h-5" />
                <span>Submit Your Research</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'scope' && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-xl shadow-md p-8">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">Aim & Scope</h2>
              <div className="space-y-4 text-gray-700">
                <p>
                  Transaction on Evolutionary Smart Systems is dedicated to the latest advancements in using evolutionary algorithms to design, optimize, and enhance smart systems. These systems, which can adapt and learn from their environment, can benefit from evolutionary approaches that mimic natural selection and genetic variation to find optimal or near-optimal solutions to complex problems.
                </p>
                <p>
                  The journal mainly focuses on the cutting-edge intersection of evolutionary computation and smart system technologies. The journal aims to advance research and disseminate knowledge in areas like nature-inspired algorithms and sophisticated evolutionary methods and integrate these techniques within smart systems.
                </p>
                
                <h3 className="text-xl font-bold text-gray-800 mt-6 mb-3">Key Areas of Interest:</h3>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Evolutionary Design of Neural Architectures</li>
                  <li>Adaptive Smart Grids and Energy Optimization</li>
                  <li>Smart Cities and Evolutionary Algorithms</li>
                  <li>Evolutionary Robotics</li>
                  <li>Personalized Medicine using Genetic Algorithms</li>
                  <li>Swarm Intelligence and Smart Systems</li>
                  <li>Self-healing Systems</li>
                  <li>Evolutionary Multi-objective Optimization</li>
                  <li>Quantum Computing with Evolutionary Methods</li>
                  <li>Meta-verse and Pervasive Computing Applications</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'archives' && (
          <div className="max-w-5xl mx-auto">
            <div className="bg-white rounded-xl shadow-md p-8 mb-6">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">Archives</h2>
              <div className="mb-6">
                <div className="relative">
                  <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by title, author, or keywords..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="space-y-4">
                {filteredPapers.map(paper => (
                  <div key={paper.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition">
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">{paper.title}</h3>
                    <p className="text-gray-600 mb-2">{paper.authors}</p>
                    <p className="text-gray-700 mb-3">{paper.abstract}</p>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {paper.keywords.map((keyword, idx) => (
                        <span key={idx} className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-sm">
                          {keyword}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <span>{paper.category}</span>
                      <span>•</span>
                      <span>Published: {paper.submittedDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'guidelines' && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-xl shadow-md p-8">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">Author Guidelines</h2>
              <div className="space-y-6 text-gray-700">
                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">Scope and Mission</h3>
                  <p>ToESS is dedicated to publishing groundbreaking research in the field of evolutionary smart systems. Covering a broad spectrum of topics, we emphasize innovative approaches and applications in this dynamic field.</p>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">Manuscript Preparation</h3>
                  <ul className="list-disc pl-6 space-y-2">
                    <li><strong>Format:</strong> Manuscripts must adhere to the standards set by the Committee on Publication Ethics (COPE)</li>
                    <li><strong>Structure:</strong> Include title, author information, abstract, keywords, main text, figures, tables, and references</li>
                    <li><strong>File Type:</strong> Submit manuscripts in Word format (.docx) with activated page and line numbering</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">Submission Process</h3>
                  <ul className="list-disc pl-6 space-y-2">
                    <li><strong>Online Submission:</strong> Manuscripts should be submitted through our online system. There is no submission fee</li>
                    <li><strong>Cover Letter:</strong> A signed cover letter must be included, addressing conflicts of interest</li>
                    <li><strong>Consent Forms:</strong> Include consent forms where applicable</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">Review Process</h3>
                  <ul className="list-disc pl-6 space-y-2">
                    <li><strong>Initial Check:</strong> Manuscripts undergo plagiarism checks and are then assigned to an editor</li>
                    <li><strong>Peer Review:</strong> Submissions are reviewed anonymously by experts</li>
                    <li><strong>Timeline:</strong> The review process typically takes 21 days, subject to reviewer availability</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">Article Processing Charge</h3>
                  <p>ToESS charges an APC of <strong>1000 INR</strong> for publishing articles online. The equivalent in USD will be based on the current exchange rate.</p>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">After Acceptance</h3>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>Accepted manuscripts undergo copyediting and PDF production (approximately 3 working days)</li>
                    <li>Published articles are openly accessible with a unique DOI</li>
                    <li>Articles are promoted on various social and academic platforms</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'submission' && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-10">
              <div className="text-center mb-8">
                <div className="inline-block bg-indigo-100 text-indigo-800 px-4 py-2 rounded-full text-sm font-semibold mb-4">
                  Secure Submission Portal
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-3">Manuscript Submission</h2>
                <p className="text-gray-600">All submissions are reviewed according to our rigorous peer-review standards</p>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
                <h3 className="font-bold text-blue-900 mb-3 flex items-center">
                  <Info className="w-5 h-5 mr-2" />
                  Submission Guidelines
                </h3>
                <ul className="text-sm text-blue-800 space-y-2">
                  <li>• All fields marked with asterisk (*) are mandatory</li>
                  <li>• Manuscripts must be submitted in Word (.docx) or PDF format</li>
                  <li>• Maximum file size: 10MB</li>
                  <li>• You will receive a unique Manuscript ID upon successful submission</li>
                  <li>• Initial review decision within 21 days</li>
                </ul>
              </div>

              <form className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Corresponding Author *
                    </label>
                    <input
                      type="text"
                      required
                      value={submissionForm.correspondingAuthor}
                      onChange={(e) => setSubmissionForm({...submissionForm, correspondingAuthor: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                      placeholder="Dr. John Smith"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={submissionForm.email}
                      onChange={(e) => setSubmissionForm({...submissionForm, email: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                      placeholder="author@university.edu"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Manuscript Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={submissionForm.title}
                    onChange={(e) => setSubmissionForm({...submissionForm, title: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                    placeholder="Enter the full title of your manuscript"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      value={submissionForm.mobile}
                      onChange={(e) => setSubmissionForm({...submissionForm, mobile: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                      placeholder="+1 234 567 8900"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Country
                    </label>
                    <input
                      type="text"
                      value={submissionForm.country}
                      onChange={(e) => setSubmissionForm({...submissionForm, country: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                      placeholder="United States"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Institutional Address
                  </label>
                  <input
                    type="text"
                    value={submissionForm.address}
                    onChange={(e) => setSubmissionForm({...submissionForm, address: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                    placeholder="University name and full address"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Cover Letter / Additional Information
                  </label>
                  <textarea
                    rows={5}
                    value={submissionForm.message}
                    onChange={(e) => setSubmissionForm({...submissionForm, message: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                    placeholder="Brief description of your research, its significance, and any additional information for the editors..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Upload Manuscript File *
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-xl p-10 text-center hover:border-indigo-500 hover:bg-indigo-50/50 transition cursor-pointer">
                    <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      required
                      onChange={(e) => setSubmissionForm({...submissionForm, file: e.target.files[0]})}
                      className="hidden"
                      id="file-upload"
                    />
                    <label htmlFor="file-upload" className="cursor-pointer">
                      <span className="text-indigo-600 hover:text-indigo-700 font-semibold text-lg">Click to upload</span>
                      <span className="text-gray-500"> or drag and drop</span>
                    </label>
                    <p className="text-sm text-gray-500 mt-3">Accepted formats: PDF, DOC, DOCX (Maximum 10MB)</p>
                    {submissionForm.file && (
                      <div className="mt-4 inline-flex items-center space-x-2 bg-green-100 text-green-800 px-4 py-2 rounded-lg">
                        <CheckCircle className="w-5 h-5" />
                        <span className="font-medium">{submissionForm.file.name}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                  <label className="flex items-start space-x-3 cursor-pointer">
                    <input type="checkbox" required className="mt-1 w-4 h-4 text-indigo-600" />
                    <span className="text-sm text-gray-700">
                      I confirm that this manuscript is original work, has not been published elsewhere, and is not under consideration by another journal. I agree to the journal's submission policies and ethical guidelines in accordance with COPE standards.
                    </span>
                  </label>
                </div>

                <div className="flex space-x-4 pt-4">
                  <button
                    type="button"
                    onClick={handleSubmission}
                    disabled={loading}
                    className="flex-1 bg-indigo-600 text-white py-4 rounded-xl hover:bg-indigo-700 transition font-semibold text-lg shadow-md hover:shadow-lg flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    <Upload className="w-5 h-5" />
                    <span>{loading ? 'Submitting...' : 'Submit Manuscript'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmissionForm({
                      correspondingAuthor: '',
                      email: '',
                      title: '',
                      mobile: '',
                      country: '',
                      address: '',
                      message: '',
                      file: null
                    })}
                    className="px-10 bg-gray-200 text-gray-700 py-4 rounded-xl hover:bg-gray-300 transition font-semibold"
                  >
                    Clear Form
                  </button>
                </div>
              </form>
            </div>

            <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-6">
              <h3 className="font-bold text-green-900 mb-2 flex items-center">
                <CheckCircle className="w-5 h-5 mr-2" />
                After Submission
              </h3>
              <p className="text-sm text-green-800">
                You will receive a confirmation email with your unique Manuscript ID. Please save this ID for tracking your submission status. Our editorial team will begin the review process immediately.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'submissions' && userRole === 'admin' && (
          <div className="max-w-6xl mx-auto">
            <div className="bg-white rounded-xl shadow-md p-8">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">Manage Submissions</h2>
              <div className="space-y-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                  <h3 className="font-bold text-yellow-900 mb-2">Pending Review ({submissions.filter(s => s.status === 'submitted').length})</h3>
                  <div className="space-y-3">
                    {submissions.filter(s => s.status === 'submitted').map(submission => (
                      <div key={submission.id} className="flex justify-between items-center p-4 bg-white rounded border">
                        <div>
                          <h4 className="font-semibold">{submission.title}</h4>
                          <p className="text-sm text-gray-600">{submission.authorName} • Submitted: {new Date(submission.submittedAt).toLocaleDateString()}</p>
                        </div>
                        <div className="flex space-x-2">
                          <button className="bg-indigo-600 text-white px-4 py-2 rounded text-sm hover:bg-indigo-700">Review</button>
                          <button className="bg-gray-600 text-white px-4 py-2 rounded text-sm hover:bg-gray-700">Assign</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reviews' && userRole === 'admin' && (
          <div className="max-w-6xl mx-auto">
            <div className="bg-white rounded-xl shadow-md p-8">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">Review Management</h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                  <h3 className="font-bold text-blue-900 mb-3">Active Reviews</h3>
                  <div className="space-y-3">
                    <div className="p-3 bg-white rounded border">
                      <p className="font-medium text-sm">TOESS-2024-001</p>
                      <p className="text-xs text-gray-600">Reviewer: Dr. Smith • Due: 2024-02-15</p>
                    </div>
                    <div className="p-3 bg-white rounded border">
                      <p className="font-medium text-sm">TOESS-2024-002</p>
                      <p className="text-xs text-gray-600">Reviewer: Prof. Brown • Due: 2024-02-20</p>
                    </div>
                  </div>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                  <h3 className="font-bold text-green-900 mb-3">Review Statistics</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm">Completed This Month:</span>
                      <span className="font-semibold">{reviewStats.completed || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Average Review Time:</span>
                      <span className="font-semibold">18 days</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Pending Reviews:</span>
                      <span className="font-semibold text-red-600">{reviewStats.pending || 0}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reports' && userRole === 'admin' && (
          <div className="max-w-6xl mx-auto">
            <div className="bg-white rounded-xl shadow-md p-8">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">Editorial Reports</h2>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-6 text-center">
                  <h3 className="font-bold text-indigo-900 mb-2">Monthly Submissions</h3>
                  <div className="text-3xl font-bold text-indigo-600 mb-2">{submissions.length}</div>
                  <p className="text-sm text-indigo-700">Total submissions</p>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                  <h3 className="font-bold text-green-900 mb-2">Acceptance Rate</h3>
                  <div className="text-3xl font-bold text-green-600 mb-2">68%</div>
                  <p className="text-sm text-green-700">Industry average: 45%</p>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
                  <h3 className="font-bold text-blue-900 mb-2">Review Time</h3>
                  <div className="text-3xl font-bold text-blue-600 mb-2">21 days</div>
                  <p className="text-sm text-blue-700">Target: 21 days</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && userRole === 'admin' && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-xl shadow-md p-8">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">Editorial Settings</h2>
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-4">Review Configuration</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">Auto-assign reviewers</p>
                        <p className="text-sm text-gray-600">Automatically assign reviewers based on expertise</p>
                      </div>
                      <input type="checkbox" className="w-4 h-4 text-indigo-600" defaultChecked />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">Email notifications</p>
                        <p className="text-sm text-gray-600">Send email alerts for new submissions</p>
                      </div>
                      <input type="checkbox" className="w-4 h-4 text-indigo-600" defaultChecked />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-xl shadow-md p-8">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">Contact Us</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-4">Get in Touch</h3>
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <MapPin className="w-5 h-5 text-indigo-600 mt-1" />
                      <div>
                        <p className="font-medium">Address:</p>
                        <p className="text-gray-600">
                          #379, 5th Main, 7th Cross<br />
                          NGEF Layout, Mallathahalli<br />
                          Nagarbhavi, Bangaluru - 560 056<br />
                          Karnataka, India
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Mail className="w-5 h-5 text-indigo-600" />
                      <div>
                        <p className="font-medium">Email:</p>
                        <p className="text-gray-600">info@toess.org</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-4">Office Hours</h3>
                  <p className="text-gray-600 mb-4">Monday to Friday, 9 AM to 5 PM</p>
                  
                  <h3 className="text-xl font-bold text-gray-800 mb-4 mt-6">Quick Links</h3>
                  <ul className="space-y-2">
                    <li><button onClick={() => setActiveTab('guidelines')} className="text-indigo-600 hover:underline">Author Guidelines</button></li>
                    <li><button onClick={() => setActiveTab('scope')} className="text-indigo-600 hover:underline">Aim & Scope</button></li>
                    <li><button onClick={() => setActiveTab('submission')} className="text-indigo-600 hover:underline">Submit Manuscript</button></li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 mt-16 border-t-4 border-indigo-600">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
              <div>
                <div className="flex items-center space-x-2 mb-4">
                  <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">ToESS</h3>
                    <p className="text-xs text-gray-400">Est. 2024</p>
                  </div>
                </div>
                <p className="text-gray-400 text-sm leading-relaxed">
                  A peer-reviewed international journal dedicated to advancing research in evolutionary computation and smart systems.
                </p>
                <div className="mt-4">
                  <p className="text-xs text-gray-500">ISSN: XXXX-XXXX</p>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-bold mb-4 text-gray-300 uppercase tracking-wider">Quick Links</h3>
                <ul className="space-y-2 text-sm">
                  <li><button onClick={() => setActiveTab('scope')} className="text-gray-400 hover:text-white transition">Aim & Scope</button></li>
                  <li><button onClick={() => setActiveTab('guidelines')} className="text-gray-400 hover:text-white transition">Author Guidelines</button></li>
                  <li><button onClick={() => setActiveTab('submission')} className="text-gray-400 hover:text-white transition">Submit Manuscript</button></li>
                  <li><button onClick={() => setActiveTab('archives')} className="text-gray-400 hover:text-white transition">Archives</button></li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-bold mb-4 text-gray-300 uppercase tracking-wider">Policies</h3>
                <ul className="space-y-2 text-sm">
                  <li><span className="text-gray-400">Peer Review Policy</span></li>
                  <li><span className="text-gray-400">Open Access Policy</span></li>
                  <li><span className="text-gray-400">Ethics & Malpractice</span></li>
                  <li><span className="text-gray-400">Copyright Notice</span></li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-bold mb-4 text-gray-300 uppercase tracking-wider">Contact</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start space-x-2">
                    <Mail className="w-4 h-4 text-indigo-400 mt-0.5" />
                    <span className="text-gray-400">info@toess.org</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <MapPin className="w-4 h-4 text-indigo-400 mt-0.5" />
                    <span className="text-gray-400">Bangalore, Karnataka<br />India</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="border-t border-gray-800 pt-8">
              <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
                <p className="text-sm text-gray-500">© 2024 ToESS. All rights reserved. Published in accordance with COPE guidelines.</p>
                <div className="flex items-center space-x-4 text-xs text-gray-500">
                  <span className="flex items-center space-x-1">
                    <CheckCircle className="w-3 h-3" />
                    <span>COPE Compliant</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Award className="w-3 h-3" />
                    <span>Open Access</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}