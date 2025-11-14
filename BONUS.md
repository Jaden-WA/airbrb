# Bonus Feature 1: Global Loading Indicators for All Data-Fetching Pages
## Description
To enhance user experience and avoid UI blocking or confusing empty states, I implemented global loading states across all pages that fetch data from the backend. Whenever the user navigates to a screen that requires asynchronous data (e.g., listings, bookings, listing view, dashboard results, analytics charts, etc.), the interface now displays a Spin loading indicator until the content is ready.

## Where it is applied
1.Dashboard (initial listings + filtered search results)
2.Hosted Listings
3.Hosted Booking Management
4.Listing View (gallery + rating + reviews + availability)
5.Listing Edit / Create (gallery + existing data load)
6.Profit Graph (analytics fetch)
7.Any page that performs an async fetch on mount