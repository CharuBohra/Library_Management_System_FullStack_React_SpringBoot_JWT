import { AutoAwesome } from "@mui/icons-material";
import { statsConfig } from "./StateConfig";
import { LinearProgress, Box, Tabs, Tab } from "@mui/material";
import { useState } from "react";
import CurrentLoans from "./CurrentLoans";
import Reservations from "./Reservations";
import ReadingHistory from "./ReadingHistory";
import PageContainer from "../components/PageContainer";
import DashboardStatCard from "./DashboardStatCard";
import { useEffect } from "react";
import { getMyLoans } from "../../api/loanApi";
import { getMyReservations } from "../../api/reservationApi";
import { getMyFines } from "../../api/finesApi";
import { getErrorMessage } from "../../utils/getErrorMessage";

const READING_GOAL = 30;
const Dashboard = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({
    key: null,
    loans: [],
    reservations: [],
    fines: [],
    error: null,
  });
  const requestKey = `${reloadCount}`;

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const [loansPage, reservationsPage, fines] = await Promise.all([
          getMyLoans({ page: 0, size: 50 }),
          getMyReservations({ page: 0, size: 50 }),
          getMyFines(),
        ]);
        if (!ignore) {
          setResult({
            key: requestKey,
            loans: loansPage.content,
            reservations: reservationsPage.content,
            fines: fines,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            loans: [],
            reservations: [],
            fines: [],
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

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const loading = result.key !== requestKey;
  const loans = result.loans;
  const reservations = result.reservations;
  const fines = result.fines;

  const currentLoans = loans.filter((l) =>
    ["CHECKED_OUT", "OVERDUE"].includes(l.status),
  );
  const activeReservations = reservations.filter(
    (r) => r.status === "PENDING" || (r.status === "AVAILABLE" && !r.isExpired),
  );
  const returnedLoans = loans
    .filter((l) => ["RETURNED"].includes(l.status))
    .sort((a, b) => new Date(b.returnDate) - new Date(a.returnDate));
  const unpaidFines = fines.filter(
    (f) => f.status !== "WAIVED" && f.amountOutstanding > 0,
  );
  const outstandingFines = unpaidFines.reduce(
    (sum, f) => sum + f.amountOutstanding,
    0,
  );

  const booksRead = returnedLoans.length;

  const stateData = statsConfig({
    currentLoans: currentLoans.length,
    activeReservations: activeReservations.length,
    booksRead,
    outstandingFines,
    unpaidFinesCount: unpaidFines.length,
  });

  const percent = Math.min(100, Math.round((booksRead / READING_GOAL) * 100));

  const renderContent = () => {
    // 1. Loading
    if (loading) {
      return (
        <div className="p-8 text-gray-600 text-center">
          Loading your dashboard…
        </div>
      );
    }
    // 2. Error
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
    return (
      <>
        {/* {state card} */}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stateData.map((item) => (
            <DashboardStatCard
              bgColor={item.bgColor}
              textColor={item.textColor}
              icon={item.icon}
              value={item.value}
              title={item.title}
              subtitle={item.subtitle}
              key={item.id}
            />
          ))}
        </div>

        {/* Progress card */}
        <div className="bg-white rounded-2xl shadow-2xl p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">
                2026 Reading Goals
              </h3>
              <p className="text-gray-600">
                {booksRead} of {READING_GOAL} books read.
              </p>
            </div>
            <div className="p-3 bg-linear-to-br from-indigo-100 to-purple-100 rounded-full">
              <AutoAwesome
                sx={{
                  fontSize: 32,
                  color: "#4F46E5",
                }}
              />
            </div>
          </div>

          <LinearProgress
            variant="determinate"
            value={percent}
            sx={{
              height: 12,
              borderRadius: 6,
              backgroundColor: "#E0E7FF",
              "& .MuiLinearProgress-bar": {
                background:
                  "linear-gradient(90deg ,#4F46E5 0% , #9333EA 100% )",
                borderRadius: 6,
              },
            }}
          />

          <p className="text-sm text-gray-600 mt-2">{percent}%</p>
        </div>

        {/* Tab Section */}
        <div className="bg-white rounded-2xl shadow-2xl mb-8 overflow-hidden">
          <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
            <Tabs
              value={activeTab}
              onChange={handleTabChange}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
              aria-label="Dashboard Sections"
              sx={{
                "& .MuiTab-root": {
                  fontSize: "1rem",
                  textTransform: "none",
                  fontWeight: 600,
                },
                "& .Mui-selected": {
                  color: "#4F46E5",
                },
                "& .MuiTabs-indicator": {
                  backgroundColor: "#4F46E5",
                },
              }}
            >
              <Tab label="Current Loans" />
              <Tab label="Reservations" />
              <Tab label="Reading History" />
            </Tabs>
          </Box>
        </div>

        {/* Current Loans Tab */}
        {activeTab === 0 && <CurrentLoans loans={currentLoans} />}

        {/* Reservation Tab */}
        {activeTab === 1 && <Reservations reservations={activeReservations} />}

        {/* Reading History Tab */}
        {activeTab === 2 && <ReadingHistory loans={returnedLoans} />}
      </>
    );
  };
  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-200 via-white to-purple-100 py-8">
      <PageContainer>
        <div className="mb-8 animate-fade-in-up">
          <h1 className="text-4xl font-bold text-indigo-400 mb-2">
            My{" "}
            <span
              className="bg-linear-to-br from-indigo-600 to-purple-600 
                    bg-clip-text text-transparent"
            >
              Dashboard
            </span>
          </h1>
          <p className="text-lg text-gray-700">
            Track your reading journey and manage your Library
          </p>
        </div>
        {renderContent()}
      </PageContainer>
    </div>
  );
};

export default Dashboard;
