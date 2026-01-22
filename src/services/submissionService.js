import { 
    collection, 
    addDoc, 
    getDocs, 
    doc, 
    getDoc, 
    updateDoc, 
    deleteDoc, 
    query, 
    where, 
    orderBy, 
    limit,
    onSnapshot,
    Timestamp
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase.js'; // Make sure this path is correct

console.log('🔥 submissionService.js loaded');
console.log('📦 Firebase db:', db ? '✅ Initialized' : '❌ Not initialized');
console.log('📦 Firebase storage:', storage ? '✅ Initialized' : '❌ Not initialized');

// Submission statuses
export const SUBMISSION_STATUS = {
    SUBMITTED: 'submitted',
    UNDER_REVIEW: 'under_review',
    REVISION_REQUESTED: 'revision_requested',
    ACCEPTED: 'accepted',
    REJECTED: 'rejected',
    PUBLISHED: 'published'
};

// Create new submission
// Create new submission (without file storage)
export const createSubmission = async (submissionData, file) => {
    try {
      console.log('📝 Creating submission with file metadata only...');
      
      let fileMetadata = null;
      
      // Store file metadata instead of uploading the actual file
      if (file) {
        fileMetadata = {
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          lastModified: file.lastModified,
          // We store these for when you upgrade to Blaze plan later
          storageStatus: 'pending_upload',
          storageNote: 'Actual file storage requires Blaze plan upgrade. File is not stored in Firebase Storage.'
        };
        console.log('📁 File metadata captured:', fileMetadata);
      } else {
        console.log('📁 No file provided');
      }
      
      // Generate manuscript ID
      const manuscriptId = `TOESS-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
      console.log('🆕 Generated manuscript ID:', manuscriptId);
      
      // Add submission to Firestore with file metadata
      const docRef = await addDoc(collection(db, 'submissions'), {
        ...submissionData,
        manuscriptId,
        // Include file metadata instead of file URL
        ...(fileMetadata && { fileMetadata }),
        status: SUBMISSION_STATUS.SUBMITTED,
        submittedAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        version: 1
      });
      
      console.log('✅ Submission created successfully in Firestore:', docRef.id);
      
      return {
        id: docRef.id,
        manuscriptId,
        ...submissionData,
        // Return metadata instead of file URL
        fileMetadata,
        status: SUBMISSION_STATUS.SUBMITTED
      };
    } catch (error) {
      console.error('❌ Submission error:', error);
      throw error;
    }
  };

// Get all submissions
export const getSubmissions = async (filters = {}) => {
    try {
        console.log('📥 getSubmissions called with filters:', filters);
        let q = collection(db, 'submissions');
        
        // Apply filters
        if (filters.status) {
            q = query(q, where('status', '==', filters.status));
        }
        if (filters.authorId) {
            q = query(q, where('authorId', '==', filters.authorId));
        }
        
        // Order by submission date
        q = query(q, orderBy('submittedAt', 'desc'));
        
        const querySnapshot = await getDocs(q);
        const submissions = [];
        
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            submissions.push({
                id: doc.id,
                ...data,
                submittedAt: data.submittedAt?.toDate() || new Date(),
                updatedAt: data.updatedAt?.toDate() || new Date()
            });
        });
        
        console.log('📥 Retrieved submissions:', submissions.length);
        return submissions;
    } catch (error) {
        console.error('❌ getSubmissions error:', error);
        throw error;
    }
};

// Get submission by ID
export const getSubmission = async (submissionId) => {
    try {
        const docRef = doc(db, 'submissions', submissionId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                submittedAt: data.submittedAt?.toDate() || new Date(),
                updatedAt: data.updatedAt?.toDate() || new Date()
            };
        } else {
            throw new Error('Submission not found');
        }
    } catch (error) {
        console.error('❌ getSubmission error:', error);
        throw error;
    }
};

// Update submission status
export const updateSubmissionStatus = async (submissionId, status, notes = '') => {
    try {
        const docRef = doc(db, 'submissions', submissionId);
        await updateDoc(docRef, {
            status,
            notes,
            updatedAt: Timestamp.now()
        });
        
        return true;
    } catch (error) {
        console.error('❌ updateSubmissionStatus error:', error);
        throw error;
    }
};

// Get submissions by author
export const getAuthorSubmissions = async (authorId) => {
    try {
        console.log('📥 getAuthorSubmissions called for author:', authorId);
        const q = query(
            collection(db, 'submissions'),
            where('authorId', '==', authorId),
            orderBy('submittedAt', 'desc')
        );
        
        const querySnapshot = await getDocs(q);
        const submissions = [];
        
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            submissions.push({
                id: doc.id,
                ...data,
                submittedAt: data.submittedAt?.toDate() || new Date(),
                updatedAt: data.updatedAt?.toDate() || new Date()
            });
        });
        
        console.log('📥 Retrieved author submissions:', submissions.length);
        return submissions;
    } catch (error) {
        console.error('❌ getAuthorSubmissions error:', error);
        throw error;
    }
};

// Real-time listener for submissions
export const subscribeToSubmissions = (callback, filters = {}) => {
    let q = collection(db, 'submissions');
    
    if (filters.status) {
        q = query(q, where('status', '==', filters.status));
    }
    if (filters.authorId) {
        q = query(q, where('authorId', '==', filters.authorId));
    }
    
    q = query(q, orderBy('submittedAt', 'desc'));
    
    return onSnapshot(q, (querySnapshot) => {
        const submissions = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            submissions.push({
                id: doc.id,
                ...data,
                submittedAt: data.submittedAt?.toDate() || new Date(),
                updatedAt: data.updatedAt?.toDate() || new Date()
            });
        });
        callback(submissions);
    });
};



// Search submissions
export const searchSubmissions = async (searchTerm) => {
    try {
        const q = query(
            collection(db, 'submissions'),
            where('status', '==', SUBMISSION_STATUS.PUBLISHED)
        );
        
        const querySnapshot = await getDocs(q);
        const submissions = [];
        
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            const searchLower = searchTerm.toLowerCase();
            
            // Search in title, authors, keywords, abstract
            if (
                data.title?.toLowerCase().includes(searchLower) ||
                data.authors?.toLowerCase().includes(searchLower) ||
                data.keywords?.some(k => k.toLowerCase().includes(searchLower)) ||
                data.abstract?.toLowerCase().includes(searchLower)
            ) {
                submissions.push({
                    id: doc.id,
                    ...data,
                    submittedAt: data.submittedAt?.toDate() || new Date(),
                    updatedAt: data.updatedAt?.toDate() || new Date()
                });
            }
        });
        
        return submissions;
    } catch (error) {
        console.error('❌ searchSubmissions error:', error);
        throw error;
    }
};
