interface Ghat {
  id: number;
  name: string;
  hindiName: string;
  description: string;
  latitude: number;
  longitude: number;
  audioUrl?: string | null;
  imageUrl?: string | null;
  category?: string;
  significance?: string | null;
  timings?: string | null;
  accessibility?: string | null;
  nearbyAttractions?: string[] | null;
  createdAt?: Date | null;
}

const STORAGE_KEY = 'selectedGhat';

export const localStorageService = {
  // Save selected ghat to localStorage
  saveSelectedGhat: (ghat: Ghat | null): void => {
    try {
      if (ghat) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(ghat));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      console.error('Error saving selected ghat to localStorage:', error);
    }
  },

  // Load selected ghat from localStorage
  loadSelectedGhat: (): Ghat | null => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored) as Ghat;
      }
    } catch (error) {
      console.error('Error loading selected ghat from localStorage:', error);
    }
    return null;
  },

  // Check if localStorage is available
  isLocalStorageAvailable: (): boolean => {
    try {
      const test = '__test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (e) {
      return false;
    }
  }
};
