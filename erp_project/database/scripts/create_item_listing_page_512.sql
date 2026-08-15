-- Item Listing Page (Page 512)
-- Interactive Report showing Item Code and Item Name from RIM_STOCK_ITEMS table

BEGIN
    apex_util.remove_page(
        p_application_id => :app_id,
        p_page_id => 512
    );
END;
/

prompt Creating Page 512 - Item Listing

DECLARE
    l_page_id NUMBER := 512;
    l_app_id  NUMBER := :app_id;
BEGIN
    
    -- Create Page
    apex_page_api.create_page(
        p_flow_id => l_app_id,
        p_id => l_page_id,
        p_alias => 'ITEM-LISTING',
        p_name => 'Item Listing',
        p_title => 'Item Listing',
        p_page_template_name => 'Standard',
        p_autocomplete_off => true,
        p_warn_on_unsaved_changes => 'N'
    );
    
    -- Create Region
    apex_region_api.create_region(
        p_flow_id => l_app_id,
        p_page_id => l_page_id,
        p_region_name => 'Item Listing',
        p_region_type => 'INTERACTIVE_REPORT',
        p_region_template_name => 'Interactive Report',
        p_region_source => 'SELECT ITEM_CODE, ITEM_NAME FROM RIM_STOCK_ITEMS ORDER BY ITEM_CODE',
        p_region_sequence => 10,
        p_region_parent_region => NULL,
        p_region_id => NULL
    );
    
    COMMIT;
    
END;
/
