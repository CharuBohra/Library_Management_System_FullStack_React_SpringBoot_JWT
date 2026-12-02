import { useState } from "react";
import PageContainer from "../components/PageContainer";
import WishlistCard from "./WishlistCard";
import PageHeader from "../components/PageHeader";
import { ArrowBack, Favorite } from "@mui/icons-material";
import { getMyWishlist, removeFromWishlist } from "../../api/wishlistApi";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { Link } from "react-router";
import { useEffect } from "react";
import { createReservation, getMyReservations } from "../../api/reservationApi";

const Wishlist = () => {
  const [removingId, setRemovingId] = useState(null);
  const [reservingBookId, setReservingBookId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({
    key: null,
    wishlist: [],
    reservations: [],
    error: null,
  });
  const requestKey = `${reloadCount}`;

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const [wishlistPage, reservationsPage] = await Promise.all([
          getMyWishlist({
            page: 0,
            size: 50,
          }),
          getMyReservations({ activeOnly: true, size: 50 }).catch(() => ({
            content: [],
          })),
        ]);
        if (!ignore) {
          setResult({
            key: requestKey,
            wishlist: wishlistPage,
            reservations: reservationsPage.content,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            wishlist: [],
            reservations: [],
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
  const wishlist = result.wishlist;

  const reservedBookIds = new Set(result.reservations.map((r) => r.bookId));

  const handleRemove = async (bookId) => {
    setRemovingId(bookId);
    setActionError(null);
    try {
      await removeFromWishlist(bookId);
      setResult((prev) => ({
        ...prev,
        wishlist: prev.wishlist.filter((item) => item.book.id !== bookId),
      }));
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setRemovingId(null);
    }
  };

  const handleReserve = async (bookId) => {
    setReservingBookId(bookId);
    setActionError(null);
    try {
      const reservation = await createReservation(bookId);
      setResult((prev) => ({
        ...prev,
        reservations: [...prev.reservations, reservation],
      }));
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setReservingBookId(null);
    }
  };

  const renderWishlist = () => {
    // 1. Loading
    if (loading) {
      return (
        <div className="p-8 text-gray-600 text-center">
          Loading your Wishlist…
        </div>
      );
    }
    // 2. Error
    if (result.error) {
      return (
        <div
          role="alert"
          className="p-6 mb-5 rounded-xl bg-red-50 text-red-700 text-center border border-red-700 flex flex-col items-center gap-3"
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

    // 3.no data
    if (wishlist.length === 0) {
      return (
        <div className="flex flex-col flex-1 items-center gap-4 text-indigo-500">
          <p className="p-8 text-center text-gray-500">
            Your wishlist is empty.
          </p>
          <Link
            to={"/books"}
            className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
          >
            <ArrowBack sx={{ fontSize: 18 }} />
            Browse books.
          </Link>
        </div>
      );
    }
    return (
      <>
        {actionError && (
          <div
            role="alert"
            className="p-6 rounded-xl bg-red-50 text-red-700 text-center border border-red-700 flex flex-col items-center gap-3 mb-5"
          >
            <p className="text-red-700 font-semibold">{actionError}</p>
          </div>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-5">
          {wishlist.map((myWishlist) => (
            <WishlistCard
              key={myWishlist.id}
              wishlistItem={myWishlist}
              onRemove={handleRemove}
              removingId={removingId}
              onReserve={handleReserve}
              isReserved={reservedBookIds.has(myWishlist.book.id)}
              reservingBookId={reservingBookId}
            />
          ))}
        </div>
      </>
    );
  };
  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50 py-8">
      <PageContainer>
        <PageHeader
          title="My Wishlist"
          subtitle={
            !loading && wishlist.length > 0
              ? `${wishlist.length} ${wishlist.length === 1 ? "book" : "books"} saved for later `
              : undefined
          }
          icon={<Favorite sx={{ fontSize: 36, color: "#4F46E5" }} />}
        />
        {renderWishlist()}
      </PageContainer>
    </div>
  );
};

export default Wishlist;
