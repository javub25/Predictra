import { Button } from "@/shared/components/atoms";

interface ChatbotQuestionSelectionProps {
    disabled?: boolean;
    onSelect: (question: string) => void;
}

interface ChatbotExampleQuestionsProps extends ChatbotQuestionSelectionProps {
    mensBallonDorQuestion: string;
    womensBallonDorQuestion: string;
    usElectionsQuestion: string;
    argentinaElectionsQuestion: string;
    bitcoinQuestion: string;
}

export const EXAMPLE_QUESTIONS = {
    mensBallonDorQuestion: "Who will win the next Men's Ballon d'Or?",
    womensBallonDorQuestion: "Who will win the next Women's Ballon d'Or?",
    usElectionsQuestion: "Who will win the elections in the US?",
    argentinaElectionsQuestion: "Will Javier Milei win the next elections in Argentina?",
    bitcoinQuestion: "Will Bitcoin reach $150,000?",
};

interface ChatbotQuestionsListProps extends ChatbotQuestionSelectionProps {
    questions: string[];
}

const ChatbotQuestionsList = ({ questions, disabled = false, onSelect }: ChatbotQuestionsListProps) => {

    return <>
    {questions.map((question) => (
        <li key={question}>
            <Button
                type="button"
                variant="outline"
                disabled={disabled}
                onClick={() => onSelect(question)}
                className="h-auto w-full justify-start whitespace-normal rounded-2xl px-4 py-3 text-left text-[13px]">
                {question}
            </Button>
        </li>
    ))}    
    </>
}

export const ChatbotExampleQuestions = (
{
    mensBallonDorQuestion,
    womensBallonDorQuestion,
    usElectionsQuestion,
    argentinaElectionsQuestion,
    bitcoinQuestion,
    disabled = false,
    onSelect,
}: ChatbotExampleQuestionsProps) => 
{
    const questions = [
        mensBallonDorQuestion,
        womensBallonDorQuestion,
        usElectionsQuestion,
        argentinaElectionsQuestion,
        bitcoinQuestion,
    ];

    return (
        <ul className="grid w-full gap-2 sm:grid-cols-2" aria-label="Example questions">
            <ChatbotQuestionsList 
                questions={questions}
                disabled={disabled}
                onSelect={onSelect}
            />
        </ul>
    );
};
