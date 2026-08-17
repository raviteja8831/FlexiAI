-- FlexieAI seed data: flexie_types master, India locations, platform settings, notification templates
USE flexie_ai;

-- ============================================================
-- FLEXIE TYPES (master data — admin can add more later)
-- ============================================================
-- `placement` (Roadside/Road Divider/Junction/Flyover/Near Metro/Market Area) is on every
-- ground-level outdoor type so government-owned roadside/median inventory is filterable
-- without needing a separate type per placement context.
INSERT INTO flexie_types (name, slug, description, icon, spec_template, is_active) VALUES
('Flex Banner', 'flex-banner', 'Printed flex banner mounted on a wall or frame.', '🪧',
 JSON_ARRAY(
   JSON_OBJECT('key','width_ft','label','Width (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','height_ft','label','Height (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','material','label','Material','type','select','options',JSON_ARRAY('Vinyl Flex','Fabric','Mesh'),'required',FALSE),
   JSON_OBJECT('key','illuminated','label','Illuminated','type','boolean','required',FALSE),
   JSON_OBJECT('key','placement','label','Placement','type','select','options',JSON_ARRAY('Roadside','Road Divider','Junction','Flyover','Near Metro Station','Market Area','Other'),'required',FALSE)
 ), TRUE),
('Hoarding', 'hoarding', 'Large outdoor hoarding/billboard structure.', '🛑',
 JSON_ARRAY(
   JSON_OBJECT('key','width_ft','label','Width (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','height_ft','label','Height (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','structure_type','label','Structure Type','type','select','options',JSON_ARRAY('Unipole','Hoarding Frame','Wall Mounted'),'required',FALSE),
   JSON_OBJECT('key','illuminated','label','Illuminated','type','boolean','required',FALSE),
   JSON_OBJECT('key','traffic_visibility','label','Traffic/Visibility Notes','type','text','required',FALSE),
   JSON_OBJECT('key','placement','label','Placement','type','select','options',JSON_ARRAY('Roadside','Road Divider','Junction','Flyover','Near Metro Station','Market Area','Other'),'required',FALSE)
 ), TRUE),
('Gantry', 'gantry', 'Overhead gantry advertising structure spanning a road.', '🌉',
 JSON_ARRAY(
   JSON_OBJECT('key','width_ft','label','Width (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','height_ft','label','Height (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','illuminated','label','Illuminated','type','boolean','required',FALSE),
   JSON_OBJECT('key','placement','label','Placement','type','select','options',JSON_ARRAY('Roadside','Junction','Flyover','Highway','Other'),'required',FALSE)
 ), TRUE),
('Pole Kiosk', 'pole-kiosk', 'Small pole-mounted advertising kiosk/board.', '🪪',
 JSON_ARRAY(
   JSON_OBJECT('key','width_ft','label','Width (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','height_ft','label','Height (ft)','type','number','required',TRUE)
 ), TRUE),
('Digital Screen', 'digital-screen', 'LED/digital advertising display screen.', '📺',
 JSON_ARRAY(
   JSON_OBJECT('key','screen_size_inch','label','Screen Size (inch)','type','number','required',TRUE),
   JSON_OBJECT('key','resolution','label','Resolution','type','text','required',FALSE),
   JSON_OBJECT('key','orientation','label','Orientation','type','select','options',JSON_ARRAY('Landscape','Portrait'),'required',FALSE)
 ), TRUE),
('Bus Shelter Ad', 'bus-shelter-ad', 'Advertising panel at a bus shelter.', '🚌',
 JSON_ARRAY(
   JSON_OBJECT('key','width_ft','label','Width (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','height_ft','label','Height (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','illuminated','label','Illuminated','type','boolean','required',FALSE)
 ), TRUE),
('Road Divider Panel', 'road-divider-panel', 'Small advertising panel mounted on a road median/divider — often municipal-owned.', '🚧',
 JSON_ARRAY(
   JSON_OBJECT('key','width_ft','label','Width (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','height_ft','label','Height (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','panel_count','label','Number of Panels','type','number','required',FALSE),
   JSON_OBJECT('key','illuminated','label','Illuminated','type','boolean','required',FALSE),
   JSON_OBJECT('key','road_name','label','Road / Stretch Name','type','text','required',FALSE)
 ), TRUE),
('Metro Pillar Wrap', 'metro-pillar-wrap', 'Advertising wrap around a metro rail pillar — typically leased from the metro authority.', '🚇',
 JSON_ARRAY(
   JSON_OBJECT('key','circumference_ft','label','Circumference (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','height_ft','label','Height (ft)','type','number','required',TRUE),
   JSON_OBJECT('key','pillar_number','label','Pillar Number/ID','type','text','required',FALSE),
   JSON_OBJECT('key','metro_line','label','Metro Line','type','text','required',FALSE),
   JSON_OBJECT('key','illuminated','label','Illuminated','type','boolean','required',FALSE)
 ), TRUE);

-- ============================================================
-- LOCATIONS: India + states/UTs + major cities + a few sample areas
-- ============================================================
INSERT INTO countries (name, iso_code) VALUES ('India', 'IN');
SET @india_id = (SELECT id FROM countries WHERE name = 'India');

INSERT INTO states (country_id, name) VALUES
(@india_id, 'Andhra Pradesh'), (@india_id, 'Arunachal Pradesh'), (@india_id, 'Assam'),
(@india_id, 'Bihar'), (@india_id, 'Chhattisgarh'), (@india_id, 'Goa'),
(@india_id, 'Gujarat'), (@india_id, 'Haryana'), (@india_id, 'Himachal Pradesh'),
(@india_id, 'Jharkhand'), (@india_id, 'Karnataka'), (@india_id, 'Kerala'),
(@india_id, 'Madhya Pradesh'), (@india_id, 'Maharashtra'), (@india_id, 'Manipur'),
(@india_id, 'Meghalaya'), (@india_id, 'Mizoram'), (@india_id, 'Nagaland'),
(@india_id, 'Odisha'), (@india_id, 'Punjab'), (@india_id, 'Rajasthan'),
(@india_id, 'Sikkim'), (@india_id, 'Tamil Nadu'), (@india_id, 'Telangana'),
(@india_id, 'Tripura'), (@india_id, 'Uttar Pradesh'), (@india_id, 'Uttarakhand'),
(@india_id, 'West Bengal'), (@india_id, 'Delhi'), (@india_id, 'Jammu and Kashmir'),
(@india_id, 'Ladakh'), (@india_id, 'Chandigarh'), (@india_id, 'Puducherry');

SET @telangana_id = (SELECT id FROM states WHERE country_id = @india_id AND name = 'Telangana');
SET @karnataka_id = (SELECT id FROM states WHERE country_id = @india_id AND name = 'Karnataka');
SET @maharashtra_id = (SELECT id FROM states WHERE country_id = @india_id AND name = 'Maharashtra');
SET @delhi_id = (SELECT id FROM states WHERE country_id = @india_id AND name = 'Delhi');
SET @tamilnadu_id = (SELECT id FROM states WHERE country_id = @india_id AND name = 'Tamil Nadu');
SET @andhra_id = (SELECT id FROM states WHERE country_id = @india_id AND name = 'Andhra Pradesh');
SET @wb_id = (SELECT id FROM states WHERE country_id = @india_id AND name = 'West Bengal');
SET @gujarat_id = (SELECT id FROM states WHERE country_id = @india_id AND name = 'Gujarat');
SET @up_id = (SELECT id FROM states WHERE country_id = @india_id AND name = 'Uttar Pradesh');
SET @rajasthan_id = (SELECT id FROM states WHERE country_id = @india_id AND name = 'Rajasthan');
SET @kerala_id = (SELECT id FROM states WHERE country_id = @india_id AND name = 'Kerala');
SET @haryana_id = (SELECT id FROM states WHERE country_id = @india_id AND name = 'Haryana');

INSERT INTO cities (state_id, name, is_verified) VALUES
(@telangana_id, 'Hyderabad', TRUE), (@telangana_id, 'Warangal', TRUE),
(@karnataka_id, 'Bengaluru', TRUE), (@karnataka_id, 'Mysuru', TRUE),
(@maharashtra_id, 'Mumbai', TRUE), (@maharashtra_id, 'Pune', TRUE), (@maharashtra_id, 'Nagpur', TRUE),
(@delhi_id, 'New Delhi', TRUE),
(@tamilnadu_id, 'Chennai', TRUE), (@tamilnadu_id, 'Coimbatore', TRUE),
(@andhra_id, 'Vijayawada', TRUE), (@andhra_id, 'Visakhapatnam', TRUE),
(@wb_id, 'Kolkata', TRUE),
(@gujarat_id, 'Ahmedabad', TRUE), (@gujarat_id, 'Surat', TRUE),
(@up_id, 'Lucknow', TRUE), (@up_id, 'Noida', TRUE),
(@rajasthan_id, 'Jaipur', TRUE),
(@kerala_id, 'Kochi', TRUE),
(@haryana_id, 'Gurugram', TRUE);

SET @hyderabad_id = (SELECT id FROM cities WHERE state_id = @telangana_id AND name = 'Hyderabad');
SET @bengaluru_id = (SELECT id FROM cities WHERE state_id = @karnataka_id AND name = 'Bengaluru');

INSERT INTO areas (city_id, name, is_verified) VALUES
(@hyderabad_id, 'Banjara Hills', TRUE), (@hyderabad_id, 'Jubilee Hills', TRUE),
(@hyderabad_id, 'Gachibowli', TRUE), (@hyderabad_id, 'Kukatpally', TRUE), (@hyderabad_id, 'Madhapur', TRUE),
(@bengaluru_id, 'Koramangala', TRUE), (@bengaluru_id, 'Whitefield', TRUE), (@bengaluru_id, 'MG Road', TRUE);

-- ============================================================
-- PLATFORM SETTINGS (defaults, admin-editable)
-- ============================================================
INSERT INTO platform_settings (key_name, value) VALUES
('commission_percent', '10'),
('booking_hold_hours', '48'),
('booking_expiring_soon_days', '2'),
('payment_reconciliation_timeout_minutes', '30');

-- ============================================================
-- NOTIFICATION TEMPLATES (admin-manageable defaults)
-- ============================================================
INSERT INTO notification_templates (event_key, title_template, body_template, channels) VALUES
('booking_requested', 'New booking request', '{{customer_name}} requested to book "{{place_title}}" from {{start_date}} to {{end_date}}.', JSON_ARRAY('in_app')),
('booking_approved', 'Booking approved', 'Your booking for "{{place_title}}" ({{start_date}} to {{end_date}}) was approved. Complete payment to confirm.', JSON_ARRAY('in_app')),
('booking_rejected', 'Booking rejected', 'Your booking for "{{place_title}}" was rejected. Reason: {{reason}}', JSON_ARRAY('in_app')),
('payment_success', 'Payment successful', 'Payment of ₹{{amount}} for "{{place_title}}" was successful. Your booking is confirmed.', JSON_ARRAY('in_app')),
('payment_failed', 'Payment failed', 'Payment of ₹{{amount}} for "{{place_title}}" failed. Please try again.', JSON_ARRAY('in_app')),
('booking_expiring_soon', 'Booking ending soon', 'Your booking for "{{place_title}}" ends on {{end_date}}.', JSON_ARRAY('in_app')),
('booking_expired', 'Booking request expired', 'The booking request for "{{place_title}}" expired because the owner did not respond in time.', JSON_ARRAY('in_app')),
('booking_completed', 'Booking completed', 'Your booking for "{{place_title}}" has been completed.', JSON_ARRAY('in_app')),
('listing_approved', 'Listing approved', 'Your listing "{{place_title}}" was approved and is now live.', JSON_ARRAY('in_app')),
('listing_rejected', 'Listing rejected', 'Your listing "{{place_title}}" was rejected. Reason: {{reason}}', JSON_ARRAY('in_app')),
('payout_paid', 'Payout sent', 'A payout of ₹{{amount}} for "{{place_title}}" has been marked as paid.', JSON_ARRAY('in_app')),
('booking_cancelled', 'Booking cancelled', 'The booking for "{{place_title}}" ({{start_date}} to {{end_date}}) was cancelled by {{cancelled_by}}.', JSON_ARRAY('in_app')),
('new_listing_pending', 'New listing awaiting review', '"{{place_title}}" by {{owner_name}} was submitted for approval.', JSON_ARRAY('in_app')),
('design_assigned', 'New design brief assigned', 'You were assigned to design for "{{place_title}}". Check the brief and submit samples.', JSON_ARRAY('in_app')),
('design_samples_submitted', 'Design samples ready for review', '{{designer_name}} submitted design samples for "{{place_title}}".', JSON_ARRAY('in_app')),
('design_sample_selected', 'Design ready for your review', 'A design sample for "{{place_title}}" is ready for your approval.', JSON_ARRAY('in_app')),
('design_customer_approved', 'Design approved by customer', 'The customer approved the design for "{{place_title}}".', JSON_ARRAY('in_app')),
('design_customer_rejected', 'Design changes requested', 'The customer requested changes to the design for "{{place_title}}". Feedback: {{feedback}}', JSON_ARRAY('in_app')),
('design_deployed', 'Flex deployed', 'The final design for "{{place_title}}" has been printed and deployed on site.', JSON_ARRAY('in_app'));
