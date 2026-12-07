import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, Star, Trash2, CheckCircle, XCircle, Loader2, Search } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { useDispatch } from 'react-redux';
import { addToast } from '../../store/slices/uiSlice';
import api from '../../services/api';

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  const dispatch = useDispatch();

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/reviews`, {
        params: { status: statusFilter, search }
      });
      if (res.data.success) {
        setReviews(res.data.data);
      }
    } catch (error) {
      dispatch(addToast({ message: 'Failed to fetch reviews', type: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchReviews();
  };

  const handleStatusChange = async (id, newStatus) => {
    setActionLoading(id);
    try {
      const res = await api.patch(`/admin/reviews/${id}/status`, { status: newStatus });
      if (res.data.success) {
        dispatch(addToast({ message: res.data.message, type: 'success' }));
        fetchReviews();
      }
    } catch (error) {
      dispatch(addToast({ message: error.response?.data?.message || 'Action failed', type: 'error' }));
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    setActionLoading(id);
    try {
      const res = await api.delete(`/admin/reviews/${id}`);
      if (res.data.success) {
        dispatch(addToast({ message: 'Review deleted', type: 'success' }));
        fetchReviews();
      }
    } catch (error) {
      dispatch(addToast({ message: error.response?.data?.message || 'Failed to delete', type: 'error' }));
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">Review Management</h1>
          <p className="text-sm text-muted-foreground">Approve, reject, or delete user reviews.</p>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
          {['All', 'Pending', 'Approved', 'Rejected'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                statusFilter === s
                  ? 'bg-primary text-slate-900 dark:text-white'
                  : 'bg-card text-muted-foreground hover:bg-muted'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search reviews..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-full border border-border bg-card py-2 pl-9 pr-4 text-sm outline-none transition focus:border-primary"
          />
        </form>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : reviews.length === 0 ? (
        <Card className="flex h-40 items-center justify-center border-dashed text-muted-foreground">
          No reviews found.
        </Card>
      ) : (
        <div className="grid gap-4">
          {reviews.map((r) => (
            <Card key={r._id} className="overflow-hidden">
              <CardContent className="p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="flex gap-4">
                    {r.photo ? (
                      <img src={r.photo} alt={r.name} className="h-12 w-12 shrink-0 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-primary font-semibold text-slate-900 dark:text-white">
                        {r.name.charAt(0)}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold">{r.name}</h4>
                        <span className="text-xs text-muted-foreground">({r.email})</span>
                        <Badge variant={
                          r.status === 'Approved' ? 'success' :
                          r.status === 'Rejected' ? 'destructive' : 'warning'
                        }>
                          {r.status}
                        </Badge>
                      </div>
                      <div className="mt-1 flex items-center gap-1">
                        {[...Array(r.rating)].map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-orange-400 text-orange-400" />
                        ))}
                        <span className="ml-2 text-xs text-muted-foreground">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      {r.title && <h5 className="mt-3 font-semibold">{r.title}</h5>}
                      <p className="mt-1 text-sm text-muted-foreground">{r.message}</p>
                      
                      <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                        {r.course && <span><span className="font-semibold">Course:</span> {r.course}</span>}
                        {r.occupation && <span><span className="font-semibold">Occupation:</span> {r.occupation}</span>}
                        {r.college && <span><span className="font-semibold">College:</span> {r.college}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 md:flex-col md:items-end">
                    {r.status === 'Pending' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1 border-success text-success hover:bg-success/10"
                          onClick={() => handleStatusChange(r._id, 'Approved')}
                          disabled={actionLoading === r._id}
                        >
                          {actionLoading === r._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3" />}
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1 border-destructive text-destructive hover:bg-destructive/10"
                          onClick={() => handleStatusChange(r._id, 'Rejected')}
                          disabled={actionLoading === r._id}
                        >
                          <XCircle className="h-3 w-3" />
                          Reject
                        </Button>
                      </>
                    )}
                    {r.status === 'Rejected' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 border-success text-success hover:bg-success/10"
                        onClick={() => handleStatusChange(r._id, 'Approved')}
                        disabled={actionLoading === r._id}
                      >
                        <CheckCircle className="h-3 w-3" />
                        Approve
                      </Button>
                    )}
                    {r.status === 'Approved' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 border-destructive text-destructive hover:bg-destructive/10"
                        onClick={() => handleStatusChange(r._id, 'Rejected')}
                        disabled={actionLoading === r._id}
                      >
                        <XCircle className="h-3 w-3" />
                        Reject
                      </Button>
                    )}
                    
                    <Button
                      size="sm"
                      variant="ghost"
                      className="gap-1 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => handleDelete(r._id)}
                      disabled={actionLoading === r._id}
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
