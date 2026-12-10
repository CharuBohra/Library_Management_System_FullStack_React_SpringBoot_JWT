import {
  BookmarkAdded,
  CheckCircle,
  Dashboard,
  MenuBook,
} from "@mui/icons-material";
import PageContainer from "../components/PageContainer";
import PageHeader from "../components/PageHeader";
import { useState } from "react";
import { useEffect } from "react";
import { getBookStats } from "../../api/bookApi";
import { getAllReservations } from "../../api/reservationApi";
import { getErrorMessage } from "../../utils/getErrorMessage";
import StatCard from "../components/StatCard";

const AdminDashboard = () => {
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({
    key: null,
    stats: null,
    activeReservations: 0,
    error: null,
  });
  const requestKey = `${reloadCount}`;

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const [stats, reservationsPage] = await Promise.all([
          getBookStats(),
          getAllReservations({ activeOnly: true, size: 1 }),
        ]);
        if (!ignore) {
          setResult({
            key: requestKey,
            stats,
            activeReservations: reservationsPage.totalElements,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            stats: null,
            activeReservations: 0,
            error: getErrorMessage(error),
          });
        }
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [requestKey]);

  const loading = result.key !== requestKey;

  const renderContent = () => {
    if (loading) {
      return (
        <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50 py-8">
          <PageContainer>
            <div className="p-8 text-gray-600 text-center">Loading book…</div>
          </PageContainer>
        </div>
      );
    }
    if (result.error) {
      return (
        <div
          role="alert"
          className="p-6 rounded-xl bg-red-50 text-red-700 text-center border border-red-700 flex flex-col items-center gap-3"
        >
          <p className="text-red-700 font-semibold">{result.error}</p>
          <button
            type="button"
            onClick={() => setReloadCount((prev) => prev + 1)}
            className="px-4 py-2 text-white rounded-lg font-semibold bg-indigo-600 hover:bg-indigo-700 "
          >
            Try again
          </button>
        </div>
      );
    }
    const cards = [
      {
        id: "active",
        label: "Active books",
        icon: <MenuBook sx={{ fontSize: 24 }} />,
        value: result.stats.totalActiveBooks,
        classes: "text-indigo-600",
        to: "/admin/books",
        linkText: "Manage books",
      },
      {
        id: "available",
        label: "Available now",
        icon: <CheckCircle sx={{ fontSize: 24 }} />,
        value: result.stats.totalAvailableBooks,
        classes: "text-green-700",
        to: "/admin/books",
        linkText: "View catalogue",
      },
      {
        id: "reservations",
        label: "Active reservations",
        icon: <BookmarkAdded sx={{ fontSize: 24 }} />,
        value: result.activeReservations,
        classes: "text-amber-700",
        to: "/admin/reservations",
        linkText: "View reservations",
      },
    ];

    return (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-5">
        {cards.map((card) => (
          <StatCard
            key={card.id}
            label={card.label}
            icon={card.icon}
            value={card.value}
            hint={card.hint}
            valueClass={card.valueClass}
            to={card.to}
            linkText={card.linkText}
          />
        ))}
      </div>
    );
  };
  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-100 via-white to-purple-100 py-8">
      <PageContainer>
        <PageHeader
          title="Library Overview"
          subtitle="Key numbers for today"
          icon={<Dashboard sx={{ fontSize: 36, color: "#4F46E5" }} />}
        />
        {renderContent()}
      </PageContainer>
    </div>
  );
};

export default AdminDashboard;
