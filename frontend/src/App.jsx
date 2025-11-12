import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './Login.jsx';
import Register from './Register.jsx';
import Dashboard from './Dashboard.jsx';
import HostedListings from './HostedListing.jsx';
import ListingCreate from './ListingCreate.jsx';
import ListingEdit from './ListingEdit.jsx';
import ListingView from './ListingView.jsx';
import HostedBookingManage from './HostedBookingManage.jsx';
import ProfitGraph from './ProfitGraph.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/host" element={<HostedListings />} />
        <Route path="/host/new" element={<ListingCreate />} />
        <Route path="/host/:id" element={<ListingEdit />} />
        <Route path="/listing/:id" element={<ListingView />} />
        <Route path="/host/:id/bookings" element={<HostedBookingManage />} />
        <Route path="/profit-graph" element={<ProfitGraph />} />
      </Routes>
    </BrowserRouter>
  );
}