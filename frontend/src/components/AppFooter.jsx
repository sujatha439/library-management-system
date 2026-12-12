/**
 * Shared attribution footer for public and authenticated views.
 */
export default function AppFooter({ className = '' }) {
  return (
    <footer
      className={`border-t border-slate-200/80 py-4 px-4 sm:px-6 text-center text-xs text-slate-500 ${className}`}
    >
      <p>
        Made by me while learning &ldquo;Full-Stack Web Developer: Zero to Job-Ready&rdquo; with TTA
        Africa &middot;{' '}
        <a
          href="https://ttaafrica.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-indigo-600 hover:text-indigo-700 underline-offset-2 hover:underline"
        >
          ttaafrica.com
        </a>
      </p>
    </footer>
  );
}
