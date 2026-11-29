export interface HoraryQuestion {
  key: string;
  label: string;
  cusp: number;
  secondaryCusp?: number;
  favourable: readonly number[];
  negative: readonly number[];
  keywords: readonly string[];
}

// Main menu → sub-questions. Questions follow the KP horary list (kp-horary.xlsx), plus the
// portal's earlier questions that are not in that list. Houses: favourable = cusp sub-lord should
// signify these for "yes"; negative = houses that deny the matter.
export const HORARY_QUESTION_GROUPS = [
  { group: "Career / Job", questions: [
    { key: "job", label: "Will I get a job?", cusp: 10, secondaryCusp: 6, favourable: [2,  6,  10,  11], negative: [1,  5,  9,  12], keywords: ["job", "employment", "naukri", "get job", "will i get a job"] },
    { key: "offer_letter", label: "Will I get the selected job / offer?", cusp: 10, secondaryCusp: 3, favourable: [2,  3,  6,  10,  11], negative: [1,  5,  9,  12], keywords: ["offer letter", "appointment letter", "joining", "will i get the selected job / offer"] },
    { key: "q_when_will_i_get_a_job", label: "When will I get a job?", cusp: 10, secondaryCusp: 6, favourable: [2,  6,  10,  11], negative: [1,  5,  9,  12], keywords: ["when will i get a job"] },
    { key: "interview", label: "Will I clear the interview?", cusp: 10, secondaryCusp: 6, favourable: [2,  6,  10,  11], negative: [5,  8,  12], keywords: ["interview", "selection", "shortlist", "will i clear the interview"] },
    { key: "promotion", label: "Will I get promotion?", cusp: 10, favourable: [2,  6,  10,  11], negative: [5,  8,  12], keywords: ["promotion", "raise post", "will i get promotion"] },
    { key: "salary_hike", label: "Will salary increase?", cusp: 6, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["salary", "hike", "increment", "will salary increase"] },
    { key: "transfer", label: "Will I get a transfer?", cusp: 10, secondaryCusp: 3, favourable: [3,  10,  12], negative: [4,  11], keywords: ["transfer", "relocation", "will i get a transfer"] },
    { key: "q_will_i_get_onsite_foreign_posting", label: "Will I get onsite / foreign posting?", cusp: 12, secondaryCusp: 9, favourable: [3,  9,  10,  12], negative: [4,  11], keywords: ["will i get onsite / foreign posting"] },
    { key: "resignation", label: "Should I resign or change job?", cusp: 10, favourable: [5,  9,  10,  11], negative: [2,  6], keywords: ["resign", "change job", "switch", "should i resign or change job"] },
    { key: "q_will_i_retain_my_job", label: "Will I retain my job?", cusp: 10, secondaryCusp: 6, favourable: [2,  6,  10,  11], negative: [1,  5,  9,  12], keywords: ["will i retain my job"] },
    { key: "q_will_employer_accept_my_resignation_release_me", label: "Will employer accept my resignation / release me?", cusp: 10, favourable: [5,  9,  12], negative: [2,  6,  10,  11], keywords: ["will employer accept my resignation / release me"] },
    { key: "q_will_i_receive_pending_salary_bonus", label: "Will I receive pending salary / bonus?", cusp: 6, secondaryCusp: 11, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["will i receive pending salary / bonus"] },
    { key: "q_will_work_from_home_approval_happen", label: "Will work-from-home approval happen?", cusp: 6, secondaryCusp: 4, favourable: [2,  4,  6,  11], negative: [5,  8,  12], keywords: ["will work-from-home approval happen"] },
    { key: "q_is_this_employer_suitable_long_term", label: "Is this employer suitable long term?", cusp: 10, secondaryCusp: 6, favourable: [2,  6,  10,  11], negative: [5,  8,  12], keywords: ["is this employer suitable long term"] },
    { key: "government_job", label: "Government job", cusp: 10, favourable: [2, 6, 10, 11], negative: [5, 8, 12], keywords: ["government job", "sarkari", "psc", "upsc"] },
    { key: "job_loss", label: "Job loss / termination", cusp: 10, favourable: [1, 5, 9, 12], negative: [2, 6, 10, 11], keywords: ["job loss", "fired", "termination", "layoff", "lose job"] },
  ] },
  { group: "Business / Partnership", questions: [
    { key: "q_will_my_business_succeed", label: "Will my business succeed?", cusp: 7, secondaryCusp: 10, favourable: [2,  7,  10,  11], negative: [5,  8,  12], keywords: ["will my business succeed"] },
    { key: "business", label: "Should I start a business?", cusp: 7, secondaryCusp: 10, favourable: [2,  7,  10,  11], negative: [5,  8,  12], keywords: ["business", "startup", "venture", "should i start a business"] },
    { key: "q_when_should_i_launch", label: "When should I launch?", cusp: 10, favourable: [2,  7,  10,  11], negative: [5,  8,  12], keywords: ["when should i launch"] },
    { key: "partnership", label: "Will partnership work?", cusp: 7, favourable: [2,  7,  11], negative: [6,  8,  12], keywords: ["partner", "partnership", "will partnership work"] },
    { key: "q_can_i_trust_this_partner", label: "Can I trust this partner?", cusp: 7, favourable: [3,  7,  11], negative: [6,  8,  12], keywords: ["can i trust this partner"] },
    { key: "profit", label: "Will business make profit?", cusp: 11, favourable: [2,  6,  10,  11], negative: [5,  8,  12], keywords: ["profit", "deal", "contract", "will business make profit"] },
    { key: "q_will_business_expand", label: "Will business expand?", cusp: 10, favourable: [2,  10,  11], negative: [5,  8,  12], keywords: ["will business expand"] },
    { key: "q_will_i_get_a_client_contract", label: "Will I get a client / contract?", cusp: 7, secondaryCusp: 11, favourable: [2,  7,  11], negative: [6,  8,  12], keywords: ["will i get a client / contract"] },
    { key: "q_will_a_deal_close", label: "Will a deal close?", cusp: 7, favourable: [2,  7,  11], negative: [5,  8,  12], keywords: ["will a deal close"] },
    { key: "money_recovery", label: "Will I recover business debt?", cusp: 6, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["money back", "recover money", "lent", "will i recover business debt"] },
    { key: "q_should_i_dissolve_partnership", label: "Should I dissolve partnership?", cusp: 7, favourable: [6,  8,  12], negative: [2,  7,  11], keywords: ["should i dissolve partnership"] },
    { key: "money", label: "Money / loan received", cusp: 11, secondaryCusp: 6, favourable: [2, 6, 11], negative: [5, 8, 12], keywords: ["money", "loan", "finance"] },
  ] },
  { group: "Love / Relationship", questions: [
    { key: "q_does_this_person_love_me", label: "Does this person love me?", cusp: 5, secondaryCusp: 7, favourable: [5,  7,  11], negative: [1,  6,  10,  12], keywords: ["does this person love me"] },
    { key: "love_affair", label: "Will relationship start?", cusp: 5, favourable: [5,  7,  11], negative: [1,  6,  10,  12], keywords: ["relationship", "affair", "proposal", "will relationship start"] },
    { key: "reunion", label: "Will we reconcile?", cusp: 7, favourable: [2,  7,  11], negative: [1,  6,  10,  12], keywords: ["reunite", "come back", "patch up", "will we reconcile"] },
    { key: "q_will_relationship_continue", label: "Will relationship continue?", cusp: 5, favourable: [5,  7,  11], negative: [6,  10,  12], keywords: ["will relationship continue"] },
    { key: "marriage_specific", label: "Will we marry?", cusp: 7, favourable: [2,  7,  11], negative: [1,  6,  10], keywords: ["marry him", "marry her", "with this person", "will we marry"] },
    { key: "love_marriage", label: "Will love marriage happen?", cusp: 7, secondaryCusp: 5, favourable: [2,  5,  7,  11], negative: [1,  6,  10,  12], keywords: ["love marriage", "love", "will love marriage happen"] },
    { key: "q_will_parents_agree_to_relationship", label: "Will parents agree to relationship?", cusp: 9, secondaryCusp: 4, favourable: [5,  7,  11], negative: [6,  8,  12], keywords: ["will parents agree to relationship"] },
    { key: "q_is_there_a_third_person", label: "Is there a third person?", cusp: 7, favourable: [5,  8,  12], negative: [7,  11], keywords: ["is there a third person"] },
    { key: "q_will_my_ex_return", label: "Will my ex return?", cusp: 7, favourable: [2,  7,  11], negative: [1,  6,  10,  12], keywords: ["will my ex return"] },
    { key: "q_when_will_i_meet_my_partner", label: "When will I meet my partner?", cusp: 7, favourable: [2,  5,  7,  11], negative: [1,  6,  10], keywords: ["when will i meet my partner"] },
  ] },
  { group: "Marriage / Divorce", questions: [
    { key: "marriage", label: "Will I get married?", cusp: 7, favourable: [2,  7,  11], negative: [1,  6,  10], keywords: ["marry", "marriage", "shaadi", "vivah", "will i get married"] },
    { key: "q_when_will_marriage_happen", label: "When will marriage happen?", cusp: 7, favourable: [2,  7,  11], negative: [1,  6,  10], keywords: ["when will marriage happen"] },
    { key: "engagement", label: "Will engagement happen?", cusp: 7, favourable: [2,  7,  11], negative: [1,  6,  10], keywords: ["engagement", "sagai", "roka", "will engagement happen"] },
    { key: "q_will_marriage_be_delayed", label: "Will marriage be delayed?", cusp: 7, favourable: [1,  6,  10,  12], negative: [2,  7,  11], keywords: ["will marriage be delayed"] },
    { key: "q_will_married_life_improve", label: "Will married life improve?", cusp: 7, favourable: [2,  7,  11], negative: [6,  8,  12], keywords: ["will married life improve"] },
    { key: "q_will_separation_occur", label: "Will separation occur?", cusp: 7, favourable: [1,  6,  10,  12], negative: [2,  7,  11], keywords: ["will separation occur"] },
    { key: "divorce", label: "Will divorce happen?", cusp: 7, favourable: [1,  6,  10,  12], negative: [2,  7,  11], keywords: ["divorce", "separation", "separate", "talaq", "will divorce happen"] },
    { key: "q_will_divorce_case_settle", label: "Will divorce case settle?", cusp: 6, secondaryCusp: 7, favourable: [1,  6,  11], negative: [5,  8,  12], keywords: ["will divorce case settle"] },
    { key: "q_will_spouse_return_after_separation", label: "Will spouse return after separation?", cusp: 7, favourable: [2,  7,  11], negative: [1,  6,  10,  12], keywords: ["will spouse return after separation"] },
    { key: "second_marriage", label: "Second marriage", cusp: 7, favourable: [2, 7, 9, 11], negative: [1, 6, 10], keywords: ["second marriage", "remarry", "remarriage"] },
  ] },
  { group: "Missing Person", questions: [
    { key: "q_where_is_the_missing_person", label: "Where is the missing person?", cusp: 4, favourable: [2,  4,  11], negative: [3,  8,  12], keywords: ["where is the missing person"] },
    { key: "missing_person", label: "Will the missing person be found?", cusp: 4, favourable: [2,  4,  11], negative: [3,  8,  12], keywords: ["missing person", "run away", "will the missing person be found"] },
    { key: "q_is_the_person_safe", label: "Is the person safe?", cusp: 1, favourable: [1,  5,  11], negative: [6,  8,  12], keywords: ["is the person safe"] },
    { key: "q_will_the_person_contact_me", label: "Will the person contact me?", cusp: 3, secondaryCusp: 11, favourable: [3,  11], negative: [5,  8,  12], keywords: ["will the person contact me"] },
    { key: "q_when_will_contact_return_happen", label: "When will contact / return happen?", cusp: 4, favourable: [2,  4,  11], negative: [3,  8,  12], keywords: ["when will contact / return happen"] },
  ] },
  { group: "Lost / Missing Item", questions: [
    { key: "lost_article", label: "Will I find the lost item?", cusp: 2, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["lost", "missing item", "find", "will i find the lost item"] },
    { key: "q_where_is_the_lost_item", label: "Where is the lost item?", cusp: 2, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["where is the lost item"] },
    { key: "q_was_it_stolen", label: "Was it stolen?", cusp: 7, favourable: [6,  7,  12], negative: [2,  4,  11], keywords: ["was it stolen"] },
    { key: "theft_recovery", label: "Will stolen item be recovered?", cusp: 2, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["theft", "stolen", "will stolen item be recovered"] },
    { key: "q_when_will_i_recover_it", label: "When will I recover it?", cusp: 2, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["when will i recover it"] },
  ] },
  { group: "Inheritance / Will", questions: [
    { key: "q_will_i_receive_inheritance", label: "Will I receive inheritance?", cusp: 8, secondaryCusp: 2, favourable: [2,  8,  11], negative: [5,  6,  12], keywords: ["will i receive inheritance"] },
    { key: "q_will_ancestral_property_be_divided", label: "Will ancestral property be divided?", cusp: 4, secondaryCusp: 8, favourable: [4,  8,  11], negative: [3,  12], keywords: ["will ancestral property be divided"] },
    { key: "q_will_the_will_be_executed_in_my_favour", label: "Will the will be executed in my favour?", cusp: 8, favourable: [2,  8,  11], negative: [6,  12], keywords: ["will the will be executed in my favour"] },
    { key: "q_will_i_win_inheritance_dispute", label: "Will I win inheritance dispute?", cusp: 6, secondaryCusp: 8, favourable: [1,  6,  8,  11], negative: [5,  7,  12], keywords: ["will i win inheritance dispute"] },
  ] },
  { group: "Children", questions: [
    { key: "pregnancy", label: "Will I have a child?", cusp: 5, favourable: [2,  5,  11], negative: [1,  4,  10], keywords: ["pregnant", "conceive", "child", "will i have a child"] },
    { key: "childbirth", label: "When will childbirth happen?", cusp: 5, favourable: [2,  5,  11], negative: [1,  4,  8,  10,  12], keywords: ["delivery", "childbirth", "when will childbirth happen"] },
    { key: "q_will_conception_happen", label: "Will conception happen?", cusp: 5, favourable: [2,  5,  11], negative: [1,  4,  10], keywords: ["will conception happen"] },
    { key: "adoption", label: "Will adoption happen?", cusp: 5, favourable: [5,  11], negative: [1,  4,  10], keywords: ["adopt", "adoption", "will adoption happen"] },
    { key: "q_will_my_child_s_education_progress", label: "Will my child's education progress?", cusp: 8, favourable: [1,  3,  8], negative: [4,  7,  12], keywords: ["will my child's education progress"] },
    { key: "q_will_my_child_s_wellbeing_improve", label: "Will my child's wellbeing improve?", cusp: 5, favourable: [3,  5,  9], negative: [4,  10,  12], keywords: ["will my child's wellbeing improve"] },
  ] },
  { group: "Parents / Family", questions: [
    { key: "q_will_father_recover_be_well", label: "Will father recover / be well?", cusp: 9, favourable: [1,  7,  9], negative: [2,  4,  8], keywords: ["will father recover / be well"] },
    { key: "q_will_mother_recover_be_well", label: "Will mother recover / be well?", cusp: 4, favourable: [2,  4,  8], negative: [3,  9,  11], keywords: ["will mother recover / be well"] },
    { key: "q_will_parent_agree_to_my_decision", label: "Will parent agree to my decision?", cusp: 11, favourable: [2,  3,  11], negative: [5,  8,  12], keywords: ["will parent agree to my decision"] },
    { key: "q_will_i_reunite_with_family", label: "Will I reunite with family?", cusp: 4, favourable: [2,  4,  11], negative: [3,  8,  12], keywords: ["will i reunite with family"] },
    { key: "q_will_sibling_help_me", label: "Will sibling help me?", cusp: 3, favourable: [2,  3,  11], negative: [8,  12], keywords: ["will sibling help me"] },
    { key: "q_will_relative_visit_contact_me", label: "Will relative visit / contact me?", cusp: 3, favourable: [3,  11], negative: [8,  12], keywords: ["will relative visit / contact me"] },
    { key: "q_will_family_dispute_resolve", label: "Will family dispute resolve?", cusp: 2, secondaryCusp: 4, favourable: [2,  4,  11], negative: [6,  8,  12], keywords: ["will family dispute resolve"] },
  ] },
  { group: "House / Property", questions: [
    { key: "buy_property", label: "Will I buy a house?", cusp: 4, favourable: [4,  11,  12], negative: [3,  5,  10], keywords: ["buy house", "property", "flat", "plot", "will i buy a house"] },
    { key: "q_when_will_i_buy_property", label: "When will I buy property?", cusp: 4, favourable: [4,  11,  12], negative: [3,  5,  10], keywords: ["when will i buy property"] },
    { key: "q_will_i_get_a_home_loan", label: "Will I get a home loan?", cusp: 6, secondaryCusp: 4, favourable: [2,  4,  6,  11], negative: [8,  12], keywords: ["will i get a home loan"] },
    { key: "q_will_property_registration_complete", label: "Will property registration complete?", cusp: 4, favourable: [4,  9,  11], negative: [3,  8,  12], keywords: ["will property registration complete"] },
    { key: "sell_property", label: "Will I sell my house?", cusp: 4, secondaryCusp: 10, favourable: [3,  10,  11], negative: [4,  12], keywords: ["sell house", "sell property", "will i sell my house"] },
    { key: "q_will_property_dispute_resolve", label: "Will property dispute resolve?", cusp: 6, secondaryCusp: 4, favourable: [1,  4,  6,  11], negative: [5,  8,  12], keywords: ["will property dispute resolve"] },
    { key: "q_will_tenant_vacate", label: "Will tenant vacate?", cusp: 4, favourable: [3,  10,  12], negative: [4,  11], keywords: ["will tenant vacate"] },
    { key: "q_will_i_get_possession_of_flat", label: "Will I get possession of flat?", cusp: 4, favourable: [4,  11,  12], negative: [3,  5,  10], keywords: ["will i get possession of flat"] },
    { key: "rent", label: "Get on rent / tenant", cusp: 4, favourable: [4, 11], negative: [3, 12], keywords: ["rent", "tenant"] },
  ] },
  { group: "Vehicle", questions: [
    { key: "buy_vehicle", label: "Will I buy a vehicle?", cusp: 4, favourable: [4,  11,  12], negative: [3,  8], keywords: ["car", "bike", "vehicle", "will i buy a vehicle"] },
    { key: "q_will_vehicle_delivery_happen", label: "Will vehicle delivery happen?", cusp: 4, secondaryCusp: 3, favourable: [3,  4,  11], negative: [8,  12], keywords: ["will vehicle delivery happen"] },
    { key: "q_will_i_sell_my_vehicle", label: "Will I sell my vehicle?", cusp: 4, favourable: [3,  10,  11], negative: [4,  12], keywords: ["will i sell my vehicle"] },
    { key: "q_will_i_get_vehicle_loan", label: "Will I get vehicle loan?", cusp: 6, secondaryCusp: 4, favourable: [2,  4,  6,  11], negative: [8,  12], keywords: ["will i get vehicle loan"] },
    { key: "q_will_vehicle_repair_be_successful", label: "Will vehicle repair be successful?", cusp: 4, favourable: [4,  6,  11], negative: [8,  12], keywords: ["will vehicle repair be successful"] },
  ] },
  { group: "Education / Exams", questions: [
    { key: "exam_pass", label: "Will I pass the exam?", cusp: 4, secondaryCusp: 9, favourable: [4,  9,  11], negative: [3,  8,  12], keywords: ["exam", "pass", "result", "will i pass the exam"] },
    { key: "admission", label: "Will I get admission?", cusp: 4, favourable: [4,  9,  11], negative: [3,  5,  8], keywords: ["admission", "college", "university", "will i get admission"] },
    { key: "q_will_i_get_scholarship", label: "Will I get scholarship?", cusp: 11, secondaryCusp: 9, favourable: [2,  9,  11], negative: [5,  8,  12], keywords: ["will i get scholarship"] },
    { key: "q_will_i_complete_course_degree", label: "Will I complete course / degree?", cusp: 9, favourable: [4,  9,  11], negative: [3,  8,  12], keywords: ["will i complete course / degree"] },
    { key: "study_abroad", label: "Will I study abroad?", cusp: 9, secondaryCusp: 12, favourable: [4,  9,  11,  12], negative: [3,  8], keywords: ["study abroad", "will i study abroad"] },
    { key: "q_which_subject_stream_is_suitable", label: "Which subject / stream is suitable?", cusp: 4, favourable: [4,  9,  11], negative: [3,  8,  12], keywords: ["which subject / stream is suitable"] },
    { key: "higher_studies", label: "Higher studies", cusp: 9, favourable: [4, 9, 11], negative: [3, 8, 12], keywords: ["masters", "phd", "higher studies"] },
    { key: "competitive_exam", label: "Competitive exam / rank", cusp: 6, favourable: [4, 6, 9, 11], negative: [5, 8, 12], keywords: ["competitive", "neet", "jee", "cat", "gate"] },
  ] },
  { group: "Visa / Immigration", questions: [
    { key: "visa", label: "Will visa be approved?", cusp: 12, favourable: [3,  9,  11,  12], negative: [4,  8], keywords: ["visa", "will visa be approved"] },
    { key: "q_when_will_visa_arrive", label: "When will visa arrive?", cusp: 12, favourable: [3,  9,  11,  12], negative: [4,  8], keywords: ["when will visa arrive"] },
    { key: "q_will_work_permit_be_approved", label: "Will work permit be approved?", cusp: 12, secondaryCusp: 10, favourable: [3,  9,  10,  12], negative: [4,  8], keywords: ["will work permit be approved"] },
    { key: "q_will_dependent_visa_be_approved", label: "Will dependent visa be approved?", cusp: 12, secondaryCusp: 7, favourable: [3,  7,  9,  12], negative: [4,  8], keywords: ["will dependent visa be approved"] },
    { key: "settle_abroad", label: "Will permanent residency be granted?", cusp: 12, favourable: [3,  9,  12], negative: [2,  4,  11], keywords: ["settle abroad", "pr", "green card", "immigration", "will permanent residency be granted"] },
    { key: "q_will_visa_rejection_be_overturned", label: "Will visa rejection be overturned?", cusp: 12, secondaryCusp: 6, favourable: [6,  9,  11,  12], negative: [4,  8], keywords: ["will visa rejection be overturned"] },
  ] },
  { group: "Travel / Relocation", questions: [
    { key: "foreign_travel", label: "Will I travel abroad?", cusp: 12, secondaryCusp: 9, favourable: [3,  9,  12], negative: [4,  8], keywords: ["abroad", "foreign", "travel abroad", "overseas", "will i travel abroad"] },
    { key: "q_will_i_relocate_to_another_city", label: "Will I relocate to another city?", cusp: 3, secondaryCusp: 12, favourable: [3,  10,  12], negative: [4,  11], keywords: ["will i relocate to another city"] },
    { key: "short_travel", label: "Will journey be successful?", cusp: 3, favourable: [3,  9,  11], negative: [2,  4,  8], keywords: ["trip", "travel", "journey", "tour", "will journey be successful"] },
    { key: "return_traveller", label: "Will I return home?", cusp: 4, favourable: [2,  4,  11], negative: [3,  9,  12], keywords: ["return home", "come back home", "will i return home"] },
    { key: "q_will_flight_train_be_confirmed", label: "Will flight / train be confirmed?", cusp: 3, favourable: [3,  9,  11], negative: [8,  12], keywords: ["will flight / train be confirmed"] },
    { key: "q_will_i_settle_abroad", label: "Will I settle abroad?", cusp: 12, favourable: [3,  9,  12], negative: [2,  4,  11], keywords: ["will i settle abroad"] },
    { key: "pilgrimage", label: "Pilgrimage", cusp: 9, favourable: [3, 9, 12], negative: [4, 8], keywords: ["pilgrimage", "yatra", "tirth"] },
  ] },
  { group: "Purchase / Resale", questions: [
    { key: "q_should_i_purchase_this_item", label: "Should I purchase this item?", cusp: 11, favourable: [4,  11,  12], negative: [3,  5,  8], keywords: ["should i purchase this item"] },
    { key: "q_will_purchase_be_completed", label: "Will purchase be completed?", cusp: 11, favourable: [4,  11,  12], negative: [3,  5,  8], keywords: ["will purchase be completed"] },
    { key: "q_should_i_buy_this_property", label: "Should I buy this property?", cusp: 4, favourable: [4,  11,  12], negative: [3,  5,  10], keywords: ["should i buy this property"] },
    { key: "q_will_resale_second_hand_purchase_be_good", label: "Will resale / second-hand purchase be good?", cusp: 4, favourable: [2,  4,  11], negative: [5,  8,  12], keywords: ["will resale / second-hand purchase be good"] },
    { key: "q_will_i_get_a_good_resale_price", label: "Will I get a good resale price?", cusp: 11, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["will i get a good resale price"] },
    { key: "q_will_seller_reduce_price", label: "Will seller reduce price?", cusp: 7, favourable: [7,  11], negative: [6,  8,  12], keywords: ["will seller reduce price"] },
    { key: "q_will_refund_be_received", label: "Will refund be received?", cusp: 2, secondaryCusp: 11, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["will refund be received"] },
    { key: "q_will_delivery_arrive", label: "Will delivery arrive?", cusp: 3, favourable: [3,  11], negative: [8,  12], keywords: ["will delivery arrive"] },
  ] },
  { group: "Health (non-diagnostic)", questions: [
    { key: "q_will_treatment_help", label: "Will treatment help?", cusp: 1, favourable: [1,  5,  11], negative: [6,  8,  12], keywords: ["will treatment help"] },
    { key: "recovery", label: "Will recovery be favourable?", cusp: 1, favourable: [1,  5,  11], negative: [6,  8,  12], keywords: ["recover", "recovery", "illness", "cure", "will recovery be favourable"] },
    { key: "q_will_surgery_be_required", label: "Will surgery be required?", cusp: 8, favourable: [6,  8,  12], negative: [1,  5,  11], keywords: ["will surgery be required"] },
    { key: "q_will_test_report_be_favourable", label: "Will test / report be favourable?", cusp: 1, favourable: [1,  5,  11], negative: [6,  8,  12], keywords: ["will test / report be favourable"] },
    { key: "q_will_hospital_discharge_happen", label: "Will hospital discharge happen?", cusp: 12, favourable: [1,  5,  11], negative: [6,  8,  12], keywords: ["will hospital discharge happen"] },
    { key: "q_will_chronic_issue_improve", label: "Will chronic issue improve?", cusp: 1, favourable: [1,  5,  11], negative: [6,  8,  12], keywords: ["will chronic issue improve"] },
    { key: "surgery", label: "Surgery success", cusp: 1, secondaryCusp: 8, favourable: [1, 5, 11], negative: [6, 8, 12], keywords: ["surgery", "operation"] },
    { key: "hospitalisation", label: "Hospitalisation", cusp: 12, favourable: [6, 8, 12], negative: [1, 5, 11], keywords: ["hospital", "admitted"] },
    { key: "longevity", label: "Longevity — is the life-span indication favourable? (classical, non-predictive)", cusp: 8, secondaryCusp: 1, favourable: [1, 3, 8, 11], negative: [2, 7, 12], keywords: ["longevity", "ayush", "life span", "lifespan", "how long will i live"] },
  ] },
  { group: "Relatives / Social", questions: [
    { key: "q_will_relative_help_me_financially", label: "Will relative help me financially?", cusp: 3, secondaryCusp: 11, favourable: [2,  3,  11], negative: [5,  8,  12], keywords: ["will relative help me financially"] },
    { key: "q_will_relative_repay_money", label: "Will relative repay money?", cusp: 6, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["will relative repay money"] },
    { key: "q_will_relative_visit", label: "Will relative visit?", cusp: 3, favourable: [3,  11], negative: [8,  12], keywords: ["will relative visit"] },
    { key: "q_will_friend_support_me", label: "Will friend support me?", cusp: 11, favourable: [3,  11], negative: [5,  8,  12], keywords: ["will friend support me"] },
    { key: "q_will_conflict_with_relative_settle", label: "Will conflict with relative settle?", cusp: 3, secondaryCusp: 6, favourable: [3,  6,  11], negative: [5,  8,  12], keywords: ["will conflict with relative settle"] },
  ] },
  { group: "Profit / Investment / Share Market", questions: [
    { key: "q_will_this_investment_be_profitable", label: "Will this investment be profitable?", cusp: 5, secondaryCusp: 11, favourable: [2,  5,  11], negative: [8,  12], keywords: ["will this investment be profitable"] },
    { key: "speculation", label: "Will I make profit in shares?", cusp: 5, favourable: [2,  5,  11], negative: [8,  12], keywords: ["shares", "stock", "lottery", "trading", "crypto", "will i make profit in shares"] },
    { key: "q_will_i_recover_capital", label: "Will I recover capital?", cusp: 2, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["will i recover capital"] },
    { key: "q_should_i_exit_this_investment", label: "Should I exit this investment?", cusp: 5, favourable: [8,  12], negative: [2,  5,  11], keywords: ["should i exit this investment"] },
    { key: "q_will_dividend_payout_arrive", label: "Will dividend / payout arrive?", cusp: 11, favourable: [2,  5,  11], negative: [8,  12], keywords: ["will dividend / payout arrive"] },
    { key: "q_will_trading_be_successful_today", label: "Will trading be successful today?", cusp: 5, favourable: [2,  5,  11], negative: [8,  12], keywords: ["will trading be successful today"] },
  ] },
  { group: "Litigation / Court", questions: [
    { key: "win_court_case", label: "Will I win the case?", cusp: 6, favourable: [1,  6,  11], negative: [5,  7,  8,  12], keywords: ["case", "court", "litigation", "lawsuit", "win the case", "will i win the case"] },
    { key: "q_will_case_be_dismissed_in_my_favour", label: "Will case be dismissed in my favour?", cusp: 6, favourable: [1,  6,  11], negative: [5,  7,  8,  12], keywords: ["will case be dismissed in my favour"] },
    { key: "bail", label: "Will I get bail / relief?", cusp: 12, favourable: [1,  5,  11], negative: [8,  12], keywords: ["bail", "jail", "release", "will i get bail / relief"] },
    { key: "q_will_settlement_happen", label: "Will settlement happen?", cusp: 7, favourable: [3,  7,  11], negative: [6,  8,  12], keywords: ["will settlement happen"] },
    { key: "q_will_judgement_come_soon", label: "Will judgement come soon?", cusp: 6, favourable: [1,  6,  11], negative: [5,  8,  12], keywords: ["will judgement come soon"] },
    { key: "q_will_appeal_succeed", label: "Will appeal succeed?", cusp: 9, secondaryCusp: 6, favourable: [1,  6,  9,  11], negative: [5,  8,  12], keywords: ["will appeal succeed"] },
    { key: "q_will_i_recover_legal_costs_compensation", label: "Will I recover legal costs / compensation?", cusp: 6, secondaryCusp: 2, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["will i recover legal costs / compensation"] },
    { key: "police", label: "Police matter resolved", cusp: 6, favourable: [6, 11], negative: [8, 12], keywords: ["police", "fir"] },
  ] },
  { group: "Competition / Selection", questions: [
    { key: "competition", label: "Will I win the competition?", cusp: 6, favourable: [3,  6,  10,  11], negative: [5,  8,  12], keywords: ["match", "competition", "tournament", "will i win the competition"] },
    { key: "q_will_i_be_selected", label: "Will I be selected?", cusp: 10, secondaryCusp: 6, favourable: [2,  6,  10,  11], negative: [5,  8,  12], keywords: ["will i be selected"] },
    { key: "q_will_i_clear_entrance_test", label: "Will I clear entrance test?", cusp: 4, secondaryCusp: 6, favourable: [4,  6,  9,  11], negative: [5,  8,  12], keywords: ["will i clear entrance test"] },
    { key: "q_will_my_team_win", label: "Will my team win?", cusp: 6, favourable: [3,  6,  10,  11], negative: [5,  8,  12], keywords: ["will my team win"] },
    { key: "q_who_will_win_between_two_candidates", label: "Who will win between two candidates?", cusp: 6, favourable: [1,  6,  10,  11], negative: [5,  7,  12], keywords: ["who will win between two candidates"] },
  ] },
  { group: "Election / Politics", questions: [
    { key: "q_will_candidate_a_win_election", label: "Will candidate A win election?", cusp: 10, favourable: [6,  10,  11], negative: [5,  8,  12], keywords: ["will candidate a win election"] },
    { key: "q_which_of_two_candidates_will_win", label: "Which of two candidates will win?", cusp: 10, favourable: [1,  6,  10,  11], negative: [5,  7,  12], keywords: ["which of two candidates will win"] },
    { key: "election", label: "Will I win local election?", cusp: 10, favourable: [6,  10,  11], negative: [5,  8,  12], keywords: ["election", "vote", "will i win local election"] },
    { key: "q_will_party_form_government", label: "Will party form government?", cusp: 10, favourable: [6,  10,  11], negative: [5,  8,  12], keywords: ["will party form government"] },
  ] },
  { group: "Sports", questions: [
    { key: "q_will_i_my_team_win", label: "Will I / my team win?", cusp: 6, favourable: [3,  6,  10,  11], negative: [5,  8,  12], keywords: ["will i / my team win"] },
    { key: "q_which_team_will_win", label: "Which team will win?", cusp: 6, favourable: [1,  6,  10,  11], negative: [5,  7,  12], keywords: ["which team will win"] },
    { key: "q_will_player_perform_well", label: "Will player perform well?", cusp: 6, favourable: [3,  6,  10,  11], negative: [5,  8,  12], keywords: ["will player perform well"] },
    { key: "q_will_i_win_the_match_tournament", label: "Will I win the match / tournament?", cusp: 6, favourable: [3,  6,  10,  11], negative: [5,  8,  12], keywords: ["will i win the match / tournament"] },
  ] },
  { group: "Project / Work Delivery", questions: [
    { key: "q_will_project_start_on_time", label: "Will project start on time?", cusp: 10, favourable: [2,  10,  11], negative: [5,  8,  12], keywords: ["will project start on time"] },
    { key: "q_will_project_complete_successfully", label: "Will project complete successfully?", cusp: 10, favourable: [2,  6,  10,  11], negative: [5,  8,  12], keywords: ["will project complete successfully"] },
    { key: "q_will_deadline_be_met", label: "Will deadline be met?", cusp: 10, favourable: [6,  10,  11], negative: [5,  8,  12], keywords: ["will deadline be met"] },
    { key: "q_will_client_approve_deliverable", label: "Will client approve deliverable?", cusp: 7, favourable: [2,  7,  11], negative: [6,  8,  12], keywords: ["will client approve deliverable"] },
    { key: "q_will_project_be_delayed", label: "Will project be delayed?", cusp: 10, favourable: [5,  8,  12], negative: [10,  11], keywords: ["will project be delayed"] },
    { key: "q_will_funding_be_released", label: "Will funding be released?", cusp: 11, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["will funding be released"] },
  ] },
  { group: "Start Time / Event Timing", questions: [
    { key: "q_when_should_i_start_this_activity", label: "When should I start this activity?", cusp: 1, secondaryCusp: 11, favourable: [1,  10,  11], negative: [5,  8,  12], keywords: ["when should i start this activity"] },
    { key: "q_is_now_suitable_to_begin", label: "Is now suitable to begin?", cusp: 1, favourable: [1,  10,  11], negative: [6,  8,  12], keywords: ["is now suitable to begin"] },
    { key: "q_what_is_the_likely_completion_time", label: "What is the likely completion time?", cusp: 11, favourable: [10,  11], negative: [5,  8,  12], keywords: ["what is the likely completion time"] },
    { key: "q_will_event_happen_within_my_deadline", label: "Will event happen within my deadline?", cusp: 11, favourable: [2,  10,  11], negative: [5,  8,  12], keywords: ["will event happen within my deadline"] },
  ] },
  { group: "General / Other", questions: [
    { key: "q_will_my_wish_be_fulfilled", label: "Will my wish be fulfilled?", cusp: 11, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["will my wish be fulfilled"] },
    { key: "q_will_i_receive_a_positive_answer", label: "Will I receive a positive answer?", cusp: 11, favourable: [2,  6,  11], negative: [5,  8,  12], keywords: ["will i receive a positive answer"] },
    { key: "q_when_will_the_matter_resolve", label: "When will the matter resolve?", cusp: 11, favourable: [6,  11], negative: [5,  8,  12], keywords: ["when will the matter resolve"] },
    { key: "q_is_this_the_right_decision", label: "Is this the right decision?", cusp: 1, favourable: [1,  5,  9,  11], negative: [6,  8,  12], keywords: ["is this the right decision"] },
    { key: "government_approval", label: "Government favour / approval", cusp: 10, favourable: [10, 11], negative: [5, 9, 12], keywords: ["approval", "sanction", "licence"] },
  ] },
] as const satisfies readonly { group: string; questions: readonly HoraryQuestion[] }[];

export type HoraryQuestionKey = (typeof HORARY_QUESTION_GROUPS)[number]["questions"][number]["key"];
export const HORARY_QUESTIONS = Object.fromEntries(
  HORARY_QUESTION_GROUPS.flatMap(({ questions }) => questions.map((question) => [question.key, question])),
) as unknown as Record<HoraryQuestionKey, HoraryQuestion>;

export function detectQuestionCategory(text: string): HoraryQuestionKey | null {
  const normalized = text.toLocaleLowerCase().trim();
  if (!normalized) return null;

  let match: { key: HoraryQuestionKey; length: number } | null = null;
  for (const { questions } of HORARY_QUESTION_GROUPS) {
    for (const question of questions) {
      for (const keyword of question.keywords) {
        const normalizedKeyword = keyword.toLocaleLowerCase();
        if (normalized.includes(normalizedKeyword) && (!match || normalizedKeyword.length > match.length)) {
          match = { key: question.key, length: normalizedKeyword.length };
        }
      }
    }
  }
  return match?.key ?? null;
}
