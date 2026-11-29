import './locationChoices.css';

export default function LocationChoices({ locations, onSelect }) {
  if (!locations.length) return null;

  return (
    <section className="location-choice-panel" aria-labelledby="location-choice-title">
      <h2 id="location-choice-title">Choose the matching city</h2>
      <ul>
        {locations.map((location) => <li key={`${location.latitude},${location.longitude}`}>
          <button type="button" onClick={() => onSelect(location)}>
            <strong>{location.name}</strong>
            <span>{[location.state, location.country].filter(Boolean).join(', ')}</span>
          </button>
        </li>)}
      </ul>
    </section>
  );
}
