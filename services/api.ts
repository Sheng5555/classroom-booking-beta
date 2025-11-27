import { Booking, Classroom } from '../types';
import { db } from './firebase';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  deleteDoc, 
  updateDoc, 
  query, 
  where, 
  writeBatch,
  Timestamp 
} from 'firebase/firestore';

// Collection References
const COLLECTIONS = {
  CLASSROOMS: 'classrooms',
  BOOKINGS: 'bookings',
};

// --- Helper Functions ---

// Robust Date Converter
// Handles Firestore Timestamps, JS Dates, Strings, and plain objects pretending to be timestamps
const toDate = (val: any): Date => {
  if (!val) return new Date(); // Fallback for safety
  
  // 1. If it's a Firestore Timestamp (check instance or duck type method)
  if (val instanceof Timestamp) return val.toDate();
  if (typeof val.toDate === 'function') return val.toDate();
  
  // 2. If it's already a Date
  if (val instanceof Date) return val;
  
  // 3. If it's a plain object with seconds (Timestamp-like but lost prototype)
  if (typeof val === 'object' && 'seconds' in val) {
    return new Date(val.seconds * 1000);
  }

  // 4. Try string/number parsing
  return new Date(val);
};

// Convert Firestore Document to Classroom Object
const convertDocToClassroom = (doc: any): Classroom => {
  const data = doc.data();
  return {
    id: doc.id,
    name: data.name,
    equipment: data.equipment || [],
  };
};

// Convert Firestore Document to Booking Object
const convertDocToBooking = (doc: any): Booking => {
  const data = doc.data();
  return {
    id: doc.id,
    classroomId: data.classroomId,
    title: data.title,
    description: data.description,
    organizer: data.organizer,
    startTime: toDate(data.startTime),
    endTime: toDate(data.endTime),
    type: data.type,
    seriesId: data.seriesId,
    color: data.color,
  };
};

export const api = {
  // --- Classrooms ---
  
  async fetchClassrooms(): Promise<Classroom[]> {
    const querySnapshot = await getDocs(collection(db, COLLECTIONS.CLASSROOMS));
    return querySnapshot.docs.map(convertDocToClassroom);
  },

  async addClassroom(classroom: Classroom): Promise<Classroom> {
    // We use setDoc because the frontend already generates a UUID. 
    // This ensures the ID in UI matches the ID in Database.
    await setDoc(doc(db, COLLECTIONS.CLASSROOMS, classroom.id), {
      name: classroom.name,
      equipment: classroom.equipment || []
    });
    return classroom;
  },

  async updateClassroom(classroom: Classroom): Promise<Classroom> {
    const classroomRef = doc(db, COLLECTIONS.CLASSROOMS, classroom.id);
    await updateDoc(classroomRef, {
      name: classroom.name,
      equipment: classroom.equipment || []
    });
    return classroom;
  },

  async deleteClassroom(id: string): Promise<void> {
    const batch = writeBatch(db);

    // 1. Delete the classroom document
    const classroomRef = doc(db, COLLECTIONS.CLASSROOMS, id);
    batch.delete(classroomRef);

    // 2. Find and delete all bookings associated with this classroom
    const bookingsQuery = query(
      collection(db, COLLECTIONS.BOOKINGS), 
      where("classroomId", "==", id)
    );
    const bookingSnapshot = await getDocs(bookingsQuery);
    
    bookingSnapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });

    await batch.commit();
  },

  // --- Bookings ---

  async fetchBookings(): Promise<Booking[]> {
    const querySnapshot = await getDocs(collection(db, COLLECTIONS.BOOKINGS));
    return querySnapshot.docs.map(convertDocToBooking);
  },

  async createBookings(newBookings: Booking[]): Promise<Booking[]> {
    const batch = writeBatch(db);

    newBookings.forEach((booking) => {
      const docRef = doc(db, COLLECTIONS.BOOKINGS, booking.id);
      // Ensure we store dates as proper objects/timestamps
      const bookingData = {
        ...booking,
        startTime: Timestamp.fromDate(booking.startTime),
        endTime: Timestamp.fromDate(booking.endTime),
      };
      // Remove undefined fields to prevent Firestore errors
      if (booking.seriesId === undefined) delete (bookingData as any).seriesId;
      if (booking.description === undefined) delete (bookingData as any).description;

      batch.set(docRef, bookingData);
    });

    await batch.commit();
    return newBookings;
  },

  async updateBooking(booking: Booking): Promise<Booking> {
    const docRef = doc(db, COLLECTIONS.BOOKINGS, booking.id);
    
    const updateData: any = {
      title: booking.title,
      organizer: booking.organizer,
      type: booking.type,
      startTime: Timestamp.fromDate(booking.startTime),
      endTime: Timestamp.fromDate(booking.endTime),
      color: booking.color,
    };

    if (booking.seriesId) updateData.seriesId = booking.seriesId;
    if (booking.description) updateData.description = booking.description;

    await updateDoc(docRef, updateData);
    return booking;
  },

  async deleteBooking(id: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTIONS.BOOKINGS, id));
  },

  async deleteBookingSeries(seriesId: string): Promise<void> {
    // 1. Find all bookings with this seriesId
    const q = query(
      collection(db, COLLECTIONS.BOOKINGS), 
      where("seriesId", "==", seriesId)
    );
    const querySnapshot = await getDocs(q);

    // 2. batch delete
    const batch = writeBatch(db);
    querySnapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });

    await batch.commit();
  }
};