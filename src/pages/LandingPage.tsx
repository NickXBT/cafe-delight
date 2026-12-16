import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTadkaStore } from '../context/TadkaStoreContext';
import { TadkaLogo } from '../components/brand/TadkaLogo';

export const LandingPage: React.FC = () => {
  const { db } = useTadkaStore();
  const tables = db.tables.filter(t => t.isActive);
  const [token, setToken] = useState('');
  const table = tables.find(t => t.token === token) ?? tables[0];
  return (
    <main className="min-h-screen bg-cream-50 grid place-items-center p-6">
      <section className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
        <TadkaLogo variant="dark" size="md" showTagline />
        <h1 className="my-6 font-display text-4xl font-bold text-forest-900">{db.settings.name}</h1>
        {table ? (
          <>
            <label className="block text-sm font-semibold">
              Choose your table
              <select className="my-3 block w-full rounded-xl border border-stone-300 p-3" value={table.token}
                onChange={e => setToken(e.target.value)}>
                {tables.map(t => <option key={t.id} value={t.token}>{t.label}</option>)}
              </select>
            </label>
            <Link className="block rounded-xl bg-forest-900 p-4 text-center font-bold text-white"
              to={'/menu/' + encodeURIComponent(table.token) + '?' + new URLSearchParams({ r: db.settings.restaurantId, t: table.id })}>
              Open menu
            </Link>
          </>
        ) : <p>No tables are available.</p>}
        <nav className="mt-8 flex justify-between border-t border-stone-200 pt-5 font-semibold text-forest-900">
          <Link to="/kitchen">Kitchen</Link>
          <Link to="/owner">Owner dashboard</Link>
        </nav>
      </section>
    </main>
  );
};
