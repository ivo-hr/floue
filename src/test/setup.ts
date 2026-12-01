import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';
import { hideToast } from '../components/Toast';

afterEach(() => {
  cleanup();
  hideToast(); // toasts live outside React; don't carry one into the next test
});

// jsdom does not implement scrolling.
window.scrollTo = () => {};

// Async UI + IndexedDB round-trips can exceed 1s when all test files run in parallel.
configure({ asyncUtilTimeout: 4000 });
