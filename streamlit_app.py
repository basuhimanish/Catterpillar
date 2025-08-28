import os
import requests
import streamlit as st
import plotly.graph_objects as go
from datetime import date

API_URL = os.getenv("API_URL", "http://localhost:8000")

st.set_page_config(page_title="CAT Rental Dashboard", layout="wide")
st.title("CAT Smart Rental Tracking Dashboard")


@st.cache_data(ttl=30)
def fetch_json(path: str):
    url = f"{API_URL}{path}"
    r = requests.get(url, timeout=20)
    r.raise_for_status()
    return r.json()


def post_json(path: str, payload: dict):
    url = f"{API_URL}{path}"
    r = requests.post(url, json=payload, timeout=20)
    r.raise_for_status()
    return r.json()


def put_json(path: str, payload: dict):
    url = f"{API_URL}{path}"
    r = requests.put(url, json=payload, timeout=20)
    r.raise_for_status()
    return r.json()


# --- Section 1: Add Equipment (as available) ---
st.subheader("Add Equipment")
with st.form("add_equipment_form"):
    eq_type = st.text_input("Equipment Type", placeholder="Excavator")
    submitted_add = st.form_submit_button("Create Equipment")
    if submitted_add:
        if not eq_type:
            st.error("Equipment type is required.")
        else:
            try:
                created_eq = post_json("/equipment/", {"type": eq_type, "status": "available"})
                st.success(f"Equipment created with ID {created_eq['equipment_id']} (status: available)")
                st.cache_data.clear()
                st.rerun()
            except requests.HTTPError as e:
                try:
                    detail = e.response.json()
                except Exception:
                    detail = str(e)
                st.error(f"Failed to create equipment: {detail}")


# Utility: get available equipment options
@st.cache_data(ttl=15)
def get_available_equipment():
    items = fetch_json("/equipment/")
    return [e for e in items if e.get("status") == "available"]


# --- Section 2: Add Customers and Sites ---
st.subheader("Add Customers and Sites")

# Add Customer
with st.form("add_customer_form"):
    customer_name = st.text_input("Customer Name", placeholder="ACME Construction")
    customer_contact = st.text_input("Customer Contact", placeholder="contact@acme.com")
    submitted_customer = st.form_submit_button("Create Customer")
    if submitted_customer:
        if not customer_name:
            st.error("Customer name is required.")
        else:
            try:
                created_customer = post_json("/customers", {"name": customer_name, "contact": customer_contact})
                st.success(f"Customer created with ID {created_customer['customer_id']}")
                st.cache_data.clear()
                st.rerun()
            except requests.HTTPError as e:
                try:
                    detail = e.response.json()
                except Exception:
                    detail = str(e)
                st.error(f"Failed to create customer: {detail}")

# Add Site
with st.form("add_site_form"):
    try:
        customers = fetch_json("/customers")
        customer_options = [f"{c['customer_id']}: {c['name']}" for c in customers]
        customer_idx = st.selectbox(
            "Customer",
            options=list(range(len(customers))) if customers else [],
            format_func=lambda i: customer_options[i] if customers else "",
        ) if customers else None
    except Exception:
        customers = []
        customer_idx = None
    
    site_location = st.text_input("Site Location", placeholder="Houston Plant")
    submitted_site = st.form_submit_button("Create Site")
    if submitted_site:
        if customer_idx is None or not site_location:
            st.error("Select customer and enter site location.")
        else:
            try:
                created_site = post_json("/sites", {
                    "location": site_location, 
                    "customer_id": customers[customer_idx]["customer_id"]
                })
                st.success(f"Site created with ID {created_site['site_id']}")
                st.cache_data.clear()
                st.rerun()
            except requests.HTTPError as e:
                try:
                    detail = e.response.json()
                except Exception:
                    detail = str(e)
                st.error(f"Failed to create site: {detail}")

# --- Section 3: Start Rental (select available) ---
st.subheader("Start Rental")
try:
    avail = get_available_equipment()
except Exception as e:
    avail = []
    st.warning(f"Could not load available equipment: {e}")

with st.form("start_rental_form"):
    # Equipment select
    eq_display = [f"{e['equipment_id']}: {e['type']}" for e in avail]
    eq_idx = st.selectbox(
        "Equipment (available)",
        options=list(range(len(avail))) if avail else [],
        format_func=lambda i: eq_display[i] if avail else "",
    ) if avail else None

    # Customer/Site
    try:
        cust_options = fetch_json("/customers")
        site_options = fetch_json("/sites")
    except Exception:
        cust_options, site_options = [], []

    cust_display = [f"{c['customer_id']}: {c['name']}" for c in cust_options]
    site_display = [f"{s['site_id']}: {s['location']}" for s in site_options]

    cust_idx = st.selectbox(
        "Customer",
        options=list(range(len(cust_options))) if cust_options else [],
        format_func=lambda i: cust_display[i] if cust_options else "",
    ) if cust_options else None

    site_idx = st.selectbox(
        "Site",
        options=list(range(len(site_options))) if site_options else [],
        format_func=lambda i: site_display[i] if site_options else "",
    ) if site_options else None

    checkout_date = st.date_input("Check-out Date", value=date.today())
    checkin_date = st.date_input("Check-in Date", value=None)
    engine_hours_per_day = st.number_input("Engine Hours per Day", min_value=0.0, value=8.0, step=0.5)
    idle_hours_per_day = st.number_input("Idle Hours per Day", min_value=0.0, value=2.0, step=0.5)
    operating_days = st.number_input("Operating Days", min_value=1, value=7, step=1)

    submitted_rental = st.form_submit_button("Create Rental")
    if submitted_rental:
        if eq_idx is None or cust_idx is None or site_idx is None:
            st.error("Select equipment, customer, and site.")
        else:
            try:
                equipment_id = avail[eq_idx]["equipment_id"]
                customer_id = cust_options[cust_idx]["customer_id"]
                rental_payload = {
                    "equipment_id": equipment_id,
                    "site_id": site_options[site_idx]["site_id"],
                    "customer_id": customer_id,
                    "check_out_date": checkout_date.isoformat(),
                    "check_in_date": checkin_date.isoformat() if checkin_date else None,
                    "engine_hours_per_day": engine_hours_per_day,
                    "idle_hours_per_day": idle_hours_per_day,
                    "operating_days": operating_days,
                    "last_operator_id": customer_id,  # Set to same as customer_id
                }
                post_json("/rentals/", rental_payload)
                put_json(f"/equipment/{equipment_id}", {"status": "rented"})
                st.success("Rental created and equipment marked as rented.")
                st.cache_data.clear()
                st.rerun()
            except requests.HTTPError as e:
                try:
                    detail = e.response.json()
                except Exception:
                    detail = str(e)
                st.error(f"Failed to create rental: {detail}")


# --- Section 4: Mark Maintenance (select available) ---
st.subheader("Mark Equipment as Maintenance")
try:
    avail2 = get_available_equipment()
except Exception:
    avail2 = []

with st.form("maintenance_form"):
    eq_display2 = [f"{e['equipment_id']}: {e['type']}" for e in avail2]
    eq2_idx = st.selectbox(
        "Equipment (available)",
        options=list(range(len(avail2))) if avail2 else [],
        format_func=lambda i: eq_display2[i] if avail2 else "",
    ) if avail2 else None

    submitted_maint = st.form_submit_button("Mark Maintenance")
    if submitted_maint:
        if eq2_idx is None:
            st.error("Select equipment.")
        else:
            try:
                equipment_id = avail2[eq2_idx]["equipment_id"]
                put_json(f"/equipment/{equipment_id}", {"status": "maintenance"})
                st.success("Equipment marked as maintenance.")
                st.cache_data.clear()
                st.rerun()
            except requests.HTTPError as e:
                try:
                    detail = e.response.json()
                except Exception:
                    detail = str(e)
                st.error(f"Failed to mark maintenance: {detail}")


# --- Section 5: Manage Existing Rentals (Check-in) ---
st.subheader("Manage Existing Rentals")
try:
    active_rentals = fetch_json("/rentals/active")
except Exception:
    active_rentals = []

with st.form("manage_rentals_form"):
    if active_rentals:
        rental_display = [f"Rental {r['rental_id']}: Equipment {r['equipment_id']} - {r.get('check_out_date', 'N/A')}" for r in active_rentals]
        rental_idx = st.selectbox(
            "Select Rental to Check-in",
            options=list(range(len(active_rentals))),
            format_func=lambda i: rental_display[i] if active_rentals else "",
        )
        
        checkin_date = st.date_input("Check-in Date", value=date.today())
        final_engine_hours = st.number_input("Final Engine Hours", min_value=0.0, value=0.0, step=0.5)
        final_idle_hours = st.number_input("Final Idle Hours", min_value=0.0, value=0.0, step=0.5)
        
        submitted_checkin = st.form_submit_button("Check-in Rental")
        if submitted_checkin:
            try:
                rental = active_rentals[rental_idx]
                rental_id = rental['rental_id']
                equipment_id = rental['equipment_id']
                
                # Update rental with check-in information
                update_payload = {
                    "check_in_date": checkin_date.isoformat(),
                    "engine_hours_per_day": final_engine_hours,
                    "idle_hours_per_day": final_idle_hours,
                }
                put_json(f"/rentals/{rental_id}", update_payload)
                
                # Mark equipment as available
                put_json(f"/equipment/{equipment_id}", {"status": "available"})
                
                st.success("Rental checked in and equipment marked as available.")
                st.cache_data.clear()
                st.rerun()
            except requests.HTTPError as e:
                try:
                    detail = e.response.json()
                except Exception:
                    detail = str(e)
                st.error(f"Failed to check-in rental: {detail}")
    else:
        st.info("No active rentals to manage")


@st.cache_data(ttl=30)
def get_equipment_status_summary():
    return fetch_json("/rentals/equipment-status/summary")


# Equipment status summary
st.subheader("Equipment Status Summary")
try:
    summary = get_equipment_status_summary()
    if isinstance(summary, dict) and summary:
        rows = [{"status": k, "count": v} for k, v in summary.items()]
        col1, col2 = st.columns(2)
        with col1:
            st.table(rows)
        with col2:
            fig = go.Figure(data=[go.Bar(x=[r["status"] for r in rows], y=[r["count"] for r in rows])])
            fig.update_layout(title="Equipment by Status", xaxis_title="Status", yaxis_title="Count")
            st.plotly_chart(fig, use_container_width=True)
    else:
        st.info("No equipment summary available")
except Exception as e:
    st.error(f"Failed to load equipment summary: {e}")

# Active rentals table
st.subheader("Active Rentals")
try:
    rentals = fetch_json("/rentals/active")
    if rentals:
        st.table(rentals)
    else:
        st.info("No active rentals")
except Exception as e:
    st.error(f"Failed to load active rentals: {e}")

# All rentals table (including completed)
st.subheader("All Rentals (Active and Completed)")
try:
    all_rentals = fetch_json("/rentals/")
    if all_rentals:
        # Format the data for better display
        formatted_rentals = []
        for rental in all_rentals:
            formatted_rental = {
                "Rental ID": rental.get("rental_id"),
                "Equipment ID": rental.get("equipment_id"),
                "Customer ID": rental.get("customer_id"),
                "Site ID": rental.get("site_id"),
                "Check-out Date": rental.get("check_out_date"),
                "Check-in Date": rental.get("check_in_date", "Not checked in"),
                "Engine Hours/Day": rental.get("engine_hours_per_day", "N/A"),
                "Idle Hours/Day": rental.get("idle_hours_per_day", "N/A"),
                "Operating Days": rental.get("operating_days", "N/A"),
                "Last Operator ID": rental.get("last_operator_id", "N/A"),
                "Status": "Active" if rental.get("check_in_date") is None else "Completed"
            }
            formatted_rentals.append(formatted_rental)
        st.table(formatted_rentals)
    else:
        st.info("No rentals found")
except Exception as e:
    st.error(f"Failed to load all rentals: {e}")

# Runtime vs Idle chart
st.subheader("Runtime vs Idle Hours (by Equipment)")
try:
    runtime_idle = fetch_json("/usage/runtime_idle_by_equipment")
    if runtime_idle:
        equipment_ids = [item["equipment_id"] for item in runtime_idle]
        runtime_vals = [item["runtime_hours"] for item in runtime_idle]
        idle_vals = [item["idle_hours"] for item in runtime_idle]
        fig2 = go.Figure()
        fig2.add_bar(name="runtime_hours", x=equipment_ids, y=runtime_vals)
        fig2.add_bar(name="idle_hours", x=equipment_ids, y=idle_vals)
        fig2.update_layout(barmode="group", title="Runtime vs Idle Hours", xaxis_title="Equipment ID", yaxis_title="Hours")
        st.plotly_chart(fig2, use_container_width=True)
    else:
        st.info("No usage data available")
except Exception as e:
    st.error(f"Failed to load usage aggregates: {e}")

st.caption("API: " + API_URL)

