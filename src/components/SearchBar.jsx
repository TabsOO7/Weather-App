import { useState } from 'react';

export default function SearchBar({ onSearch }) {
  const [query, setQuery] = useState('');

  return (
    <form className="search-bar" role="search" onSubmit={(event) => {
      event.preventDefault();
      const city = query.trim();
      if (city) onSearch(city);
    }}>
      <span className="search-symbol" aria-hidden="true">⌕</span>
      <input aria-label="Search for a city" placeholder="Search for a city..." value={query} onChange={(event) => setQuery(event.target.value)} />
      <kbd>⌘ K</kbd>
    </form>
  );
}
