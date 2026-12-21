import { PoliticalCountryModel } from "./politics.model";

export type TitleMatchPattern<Name> = {
    name: Name;
    titlePattern: RegExp;
};

export type CountryRule = TitleMatchPattern<PoliticalCountryModel> & {
    searchName: string;
};

export type CountryElectionType =
    | 'presidential-election'
    | 'head-of-government'
    | 'parliamentary-election';

export type CountryElectionCategory =
    | 'presidential'
    | 'headGovernment'
    | 'parliamentary';