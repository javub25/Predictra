export type PoliticalCountryModel =
  | 'united-states'
  | 'united-kingdom'
  | 'france'
  | 'germany'
  | 'spain'
  | 'italy'
  | 'portugal'
  | 'netherlands'
  | 'poland'
  | 'hungary'
  | 'greece'
  | 'sweden'
  | 'finland'
  | 'estonia'
  | 'serbia'
  | 'turkey'
  | 'israel'
  | 'canada'
  | 'mexico'
  | 'brazil'
  | 'argentina'
  | 'colombia'
  | 'chile'
  | 'peru'
  | 'japan'
  | 'south-korea'
  | 'india'
  | 'australia'
  | 'new-zealand'
  | 'nigeria';

export type LegislativeChamberModel =
  | 'house'
  | 'senate';

export type NominatingPartyModel =
  | 'democratic'
  | 'republican';

export type ContestedOfficeModel =
  | 'president'
  | 'vice-president'
  | 'senator'
  | 'governor';

export type ElectionScopeModel = {
  country?: PoliticalCountryModel;
  year?: number;
};

export type PresidentialElectionModel = ElectionScopeModel & {
  type: 'presidential-election';
};

export type ParliamentaryElectionModel = ElectionScopeModel & {
  type: 'parliamentary-election';
};

export type PartyControlModel = ElectionScopeModel & {
  type: 'party-control';
  chamber: LegislativeChamberModel;
};

export type PartyNomineeModel = ElectionScopeModel & {
  type: 'party-nominee';
  party?: NominatingPartyModel;
  office?: ContestedOfficeModel;
};

export type HeadOfGovernmentModel = ElectionScopeModel & {
  type: 'head-of-government';
};

export type PoliticsProbability =
  | PresidentialElectionModel
  | ParliamentaryElectionModel
  | PartyControlModel
  | PartyNomineeModel
  | HeadOfGovernmentModel;

export type CountryElectionType = (
  | PresidentialElectionModel
  | HeadOfGovernmentModel
  | ParliamentaryElectionModel
)['type'];
