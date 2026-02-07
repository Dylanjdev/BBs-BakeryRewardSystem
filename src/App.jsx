import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);

  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [redeemAmount, setRedeemAmount] = useState('');
  const [customerPoints, setCustomerPoints] = useState(null);

  const [customers, setCustomers] = useState([]);

  const [result, setResult] = useState('');

  // --- AUTH PERSISTENCE ---
  useEffect(() => {
    const stored = window.localStorage.getItem('bl_logged_in');
    if (stored === 'true') {
      setLoggedIn(true);
    }
  }, []);

  // --- LOGIN ---
  const login = async () => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setResult('Login failed: ' + error.message);
    } else {
      setLoggedIn(true);
      window.localStorage.setItem('bl_logged_in', 'true');
      setResult('Logged in successfully!');
      fetchCustomers();
    }
  };

  // --- LOGOUT ---
  const logout = async () => {
    await supabase.auth.signOut();
    setLoggedIn(false);
    setEmail('');
    setPassword('');
    setPhone('');
    setAmount('');
    setRedeemAmount('');
    setCustomerPoints(null);
    setResult('Logged out');
    window.localStorage.removeItem('bl_logged_in');
  };

  // --- ADD POINTS ---
  const addPoints = async () => {
    const dollars = Number(amount);
    const pointsToAdd = Math.floor(dollars);

    if (!phone || pointsToAdd <= 0) {
      setResult('Enter phone and valid amount.');
      return;
    }

    // Check if customer exists
    const { data } = await supabase
      .from('customers')
      .select('*')
      .eq('phone', phone)
      .single();

    if (!data) {
      // Create new customer
      await supabase.from('customers').insert([{ phone, points: pointsToAdd }]);
    } else {
      // Update points
      await supabase
        .from('customers')
        .update({ points: data.points + pointsToAdd })
        .eq('phone', phone);
    }

    // Log transaction
    await supabase.from('transactions').insert([{ phone, points: pointsToAdd, type: 'earn' }]);

    setResult(`Added ${pointsToAdd} points to ${phone}`);
    fetchPoints(); // Update displayed points
    fetchCustomers(); // Refresh customer list
  };

  // --- REDEEM POINTS ---
  const redeem = async () => {
    const redeemPoints = Number(redeemAmount);

    if (!phone) {
      setResult('Enter customer phone');
      return;
    }

    if (!redeemAmount || Number.isNaN(redeemPoints) || redeemPoints <= 0) {
      setResult('Enter a valid number of points to redeem');
      return;
    }

    const { data } = await supabase
      .from('customers')
      .select('*')
      .eq('phone', phone)
      .single();

    if (!data || data.points < redeemPoints) {
      setResult('Not enough points to redeem that amount.');
      return;
    }

    await supabase
      .from('customers')
      .update({ points: data.points - redeemPoints })
      .eq('phone', phone);

    await supabase.from('transactions').insert([{ phone, points: redeemPoints, type: 'redeem' }]);
    setResult(`Redeemed ${redeemPoints} points for ${phone}`);
    fetchPoints(); // Update displayed points
    fetchCustomers(); // Update customer list
  };

  // --- CHECK POINTS ---
  const fetchPoints = async () => {
    if (!phone) {
      setResult('Enter customer phone');
      setCustomerPoints(null);
      return;
    }

    const { data, error } = await supabase
      .from('customers')
      .select('points')
      .eq('phone', phone)
      .single();

    if (error || !data) {
      setResult('Customer not found');
      setCustomerPoints(null);
      return;
    }

    setCustomerPoints(data.points);
    setResult(`Customer ${phone} has ${data.points} points`);
  };

  // --- LOAD ALL CUSTOMERS ---
  const fetchCustomers = async () => {
    const { data, error } = await supabase
      .from('customers')
      .select('phone, points')
      .order('phone', { ascending: true });

    if (error) {
      setResult('Error loading customers');
      return;
    }

    setCustomers(data || []);
  };

  // --- DELETE CUSTOMER ---
  const deleteCustomer = async phoneToDelete => {
    const confirmText = window.prompt(
      `Type DELETE to permanently remove customer ${phoneToDelete}`
    );

    if (!confirmText || confirmText.toLowerCase() !== 'delete') {
      setResult('Delete cancelled');
      return;
    }

    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('phone', phoneToDelete);

    if (error) {
      setResult('Error deleting customer');
      return;
    }

    setResult(`Deleted customer ${phoneToDelete}`);

    // Clear selection if we deleted the currently active phone
    if (phone === phoneToDelete) {
      setPhone('');
      setCustomerPoints(null);
    }

    fetchCustomers();
  };

  // Automatically fetch points when a phone number is entered and the user is logged in
  useEffect(() => {
    if (!loggedIn || !phone) {
      return;
    }

    fetchPoints();
    // We intentionally depend only on phone and loggedIn here
  }, [phone, loggedIn]);

  // Load customers once when logged in (for persisted sessions)
  useEffect(() => {
    if (loggedIn) {
      fetchCustomers();
    }
  }, [loggedIn]);

  // --- UI ---
  if (!loggedIn) {
    return (
      <div className="min-vh-100 w-100 bg-near-white flex items-center justify-center pa3 pa4-m">
        <div className="w-100 w-70-m w-40-l bg-white br3 pa4 pa5-ns shadow-5">
          <h1 className="f3 f2-ns fw6 mb2 dark-brown">Sweet Rewards Admin</h1>
          <p className="mb4 gray f5">Sign in to manage your bakery loyalty program.</p>

          <div className="mb4">
            <label className="db fw5 f6 mb2 dark-gray">Email</label>
            <input
              className="input-reset ba b--black-10 br2 pa3 w-100 f5"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="mb4">
            <label className="db fw5 f6 mb2 dark-gray">Password</label>
            <input
              className="input-reset ba b--black-10 br2 pa3 w-100 f5"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button
            className="bn br-pill ph4 pv3 f5 fw6 white bg-orange dim pointer w-100 w-auto-ns tc"
            onClick={login}
          >
            Log in
          </button>

          {result && (
            <p className="mt3 pa2 br2 bg-washed-yellow dark-brown f6">{result}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-vh-100 w-100 bg-washed-yellow flex items-start justify-center pa3 pa4-m">
      <div className="w-100 w-90-m w-80-l bg-white br3 pa3 pa4-m pa5-l shadow-5">
        <header className="flex items-center justify-between mb4">
          <div>
            <h1 className="f2-ns f3 fw7 mb1 dark-brown">Sweet Rewards</h1>
            <p className="f6 gray">Bakery loyalty point manager</p>
          </div>
          <button
            className="bn br-pill ph3 pv2 f6 fw6 white bg-dark-red dim pointer"
            onClick={logout}
          >
            Log out
          </button>
        </header>

        <main className="flex flex-column flex-row-l">
          <section className="w-100 w-60-l pr0 pr4-l mb4 mb0-l">
            <h2 className="f4 fw6 mb2 dark-gray">Customer Purchase</h2>
            <p className="f6 gray mb4 lh-copy">
              Add points based on how much a customer spent.
            </p>

            <div className="mb4 mw6">
              <label className="db fw5 f6 mb2 dark-gray">Customer phone</label>
              <input
                className="input-reset ba b--black-10 br2 pa3 w-100 f5"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="(555) 123-4567"
              />
            </div>

            <div className="mb4 mw6">
              <label className="db fw5 f6 mb2 dark-gray">Amount spent ($)</label>
              <input
                className="input-reset ba b--black-10 br2 pa3 w-100 f5"
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="24.00"
              />
            </div>

            <div className="mb4 mw6">
              <label className="db fw5 f6 mb2 dark-gray">Points to redeem</label>
              <input
                className="input-reset ba b--black-10 br2 pa3 w-100 f5"
                type="number"
                value={redeemAmount}
                onChange={e => setRedeemAmount(e.target.value)}
                placeholder="10"
              />
            </div>

            <div className="flex flex-column flex-row-m flex-wrap items-stretch mt1">
              <button
                className="bn br-pill ph4 pv3 mr0 mr2-m mb2 f5 fw6 white bg-orange dim pointer w-100 w-auto-m tc"
                onClick={addPoints}
              >
                Add points
              </button>
              <button
                className="bn br-pill ph4 pv3 mr0 mr2-m mb2 f5 fw6 white bg-gold dim pointer w-100 w-auto-m tc"
                onClick={redeem}
              >
                Redeem points
              </button>
            </div>
          </section>

          <section className="w-100 w-40-l">
            <div className="ba b--black-10 br3 pa3 pa4-l bg-washed-blue">
              <h2 className="f4 fw6 mb3 dark-gray">Customer Summary</h2>
              {customerPoints !== null ? (
                <p className="f3 fw6 dark-brown mb3">Current points: {customerPoints}</p>
              ) : (
                <p className="f6 gray mb3">Search a customer to see their points.</p>
              )}

              {result && (
                <p className="mt2 pa2 br2 bg-washed-yellow dark-brown f6 lh-copy">
                  {result}
                </p>
              )}

              {customers.length > 0 && (
                <div className="mt4">
                  <h3 className="f6 fw6 mb2 dark-gray">All customers</h3>
                  <ul className="list pl0 ml0 mt0 mb0 lh-copy overflow-auto" style={{ maxHeight: '12rem' }}>
                    {customers.map(c => (
                      <li
                        key={c.phone}
                        className="pv2 ph2 flex justify-between items-center hover-bg-light-yellow br2 mb1"
                      >
                        <button
                          type="button"
                          className="bn bg-transparent pa0 tl pointer flex-auto"
                          onClick={() => setPhone(c.phone)}
                        >
                          <span className="f6 dark-brown dib mr2">{c.phone}</span>
                          <span className="f7 gray">{c.points ?? 0} pts</span>
                        </button>
                        <button
                          type="button"
                          className="bn br-pill ph3 pv2 f7 fw6 white bg-dark-red dim pointer ml2"
                          onClick={() => deleteCustomer(c.phone)}
                        >
                          Delete
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default App;

