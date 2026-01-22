import { 
    collection, 
    addDoc, 
    getDocs, 
    doc, 
    getDoc, 
    updateDoc, 
    query, 
    where, 
    orderBy,
    onSnapshot,
    Timestamp
  } from 'firebase/firestore';
  import { db } from '../firebase.js';
  
  // Review statuses
  export const REVIEW_STATUS = {
    ASSIGNED: 'assigned',
    IN_PROGRESS: 'in_progress',
    COMPLETED: 'completed',
    OVERDUE: 'overdue'
  };
  
  // Review decisions
  export const REVIEW_DECISION = {
    ACCEPT: 'accept',
    REJECT: 'reject',
    REVISION: 'revision'
  };
  
  // Assign reviewer to submission
  export const assignReviewer = async (submissionId, reviewerId, dueDate) => {
    try {
      const reviewData = {
        submissionId,
        reviewerId,
        status: REVIEW_STATUS.ASSIGNED,
        dueDate: Timestamp.fromDate(new Date(dueDate)),
        assignedAt: Timestamp.now(),
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      };
      
      const docRef = await addDoc(collection(db, 'reviews'), reviewData);
      
      return {
        id: docRef.id,
        ...reviewData
      };
    } catch (error) {
      throw error;
    }
  };
  
  // Get reviews for a submission
  export const getSubmissionReviews = async (submissionId) => {
    try {
      const q = query(
        collection(db, 'reviews'),
        where('submissionId', '==', submissionId)
      );
      
      const querySnapshot = await getDocs(q);
      const reviews = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        reviews.push({
          id: doc.id,
          ...data,
          dueDate: data.dueDate?.toDate() || new Date(),
          assignedAt: data.assignedAt?.toDate() || new Date(),
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        });
      });
      
      return reviews;
    } catch (error) {
      throw error;
    }
  };
  
  // Get reviews assigned to a reviewer
  export const getReviewerReviews = async (reviewerId) => {
    try {
      const q = query(
        collection(db, 'reviews'),
        where('reviewerId', '==', reviewerId),
        orderBy('assignedAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const reviews = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        reviews.push({
          id: doc.id,
          ...data,
          dueDate: data.dueDate?.toDate() || new Date(),
          assignedAt: data.assignedAt?.toDate() || new Date(),
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        });
      });
      
      return reviews;
    } catch (error) {
      throw error;
    }
  };
  
  // Update review
  export const updateReview = async (reviewId, reviewData) => {
    try {
      const docRef = doc(db, 'reviews', reviewId);
      await updateDoc(docRef, {
        ...reviewData,
        updatedAt: Timestamp.now()
      });
      
      return true;
    } catch (error) {
      throw error;
    }
  };
  
  // Submit review
  export const submitReview = async (reviewId, reviewData) => {
    try {
      const docRef = doc(db, 'reviews', reviewId);
      await updateDoc(docRef, {
        ...reviewData,
        status: REVIEW_STATUS.COMPLETED,
        submittedAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      });
      
      return true;
    } catch (error) {
      throw error;
    }
  };
  
  // Get review statistics
  export const getReviewStats = async () => {
    try {
      const q = query(collection(db, 'reviews'));
      const querySnapshot = await getDocs(q);
      
      const stats = {
        total: 0,
        completed: 0,
        inProgress: 0,
        overdue: 0
      };
      
      const now = new Date();
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        stats.total++;
        
        if (data.status === REVIEW_STATUS.COMPLETED) {
          stats.completed++;
        } else if (data.status === REVIEW_STATUS.IN_PROGRESS) {
          stats.inProgress++;
        } else if (data.dueDate && data.dueDate.toDate() < now) {
          stats.overdue++;
        }
      });
      
      return stats;
    } catch (error) {
      throw error;
    }
  };
  
  // Real-time listener for reviews
  export const subscribeToReviews = (callback, filters = {}) => {
    let q = collection(db, 'reviews');
    
    if (filters.reviewerId) {
      q = query(q, where('reviewerId', '==', filters.reviewerId));
    }
    if (filters.submissionId) {
      q = query(q, where('submissionId', '==', filters.submissionId));
    }
    if (filters.status) {
      q = query(q, where('status', '==', filters.status));
    }
    
    q = query(q, orderBy('assignedAt', 'desc'));
    
    return onSnapshot(q, (querySnapshot) => {
      const reviews = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        reviews.push({
          id: doc.id,
          ...data,
          dueDate: data.dueDate?.toDate() || new Date(),
          assignedAt: data.assignedAt?.toDate() || new Date(),
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        });
      });
      callback(reviews);
    });
  };
