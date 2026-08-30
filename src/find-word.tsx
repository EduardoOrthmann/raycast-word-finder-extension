import { ActionPanel, Action, List, Icon } from "@raycast/api";
import { useState, useEffect } from "react";
import * as cheerio from "cheerio";

// --- Domain Models ---
interface WordResult {
  term: string;
  type: "synonym" | "antonym" | "rhyme";
  context?: string;
}

interface IDictionaryClient {
  fetchWordData(query: string): Promise<WordResult[]>;
}

// --- Service Layer ---
class DicioClient implements IDictionaryClient {
  private readonly baseUrl = "https://www.dicio.com.br";

  async fetchWordData(query: string): Promise<WordResult[]> {
    if (!query) return [];

    try {
      const response = await fetch(`${this.baseUrl}/pesquisa.php?q=${encodeURIComponent(query)}`);
      const html = await response.text();
      const $ = cheerio.load(html);
      
      const synonymsQueue: { term: string; path: string }[] = [];
      const antonymsQueue: { term: string; path: string }[] = [];
      const results: WordResult[] = [];

      // 1. Isolate Synonyms
      $('h2:contains("Sinônimos")').next('p').find('a').each((_, el) => {
        synonymsQueue.push({
          term: $(el).text().trim(),
          path: $(el).attr('href') || ""
        });
      });

      // 2. Isolate Antonyms
      $('h2:contains("Antônimos")').next('p').find('a').each((_, el) => {
        antonymsQueue.push({
          term: $(el).text().trim(),
          path: $(el).attr('href') || ""
        });
      });

      // 3. Extract Rhymes (No meaning needed)
      $('h3:contains("Rimas")').next('ul').find('li a').each((_, el) => {
        results.push({ 
          term: $(el).text().trim(), 
          type: "rhyme" 
        });
      });

      // Fetch the 3rd span for a specific sub-page
      const fetchContext = async (path: string): Promise<string> => {
        if (!path) return "";
        try {
          const res = await fetch(`${this.baseUrl}${path}`);
          const subHtml = await res.text();
          const sub$ = cheerio.load(subHtml);
          // eq(2) accesses the 3rd element (0-indexed)
          return sub$('p.significado span').eq(2).text().trim();
        } catch {
          return "";
        }
      };

      // Concurrent HTTP requests to prevent blocking the UI
      const synonymResults = await Promise.all(
        synonymsQueue.map(async (item) => ({
          term: item.term,
          type: "synonym" as const,
          context: await fetchContext(item.path)
        }))
      );

      const antonymResults = await Promise.all(
        antonymsQueue.map(async (item) => ({
          term: item.term,
          type: "antonym" as const,
          context: await fetchContext(item.path)
        }))
      );

      return [...synonymResults, ...antonymResults, ...results];
    } catch (error) {
      console.error("Scraping error:", error);
      return [];
    }
  }
}

// --- UI Layer ---
export default function Command() {
  const [searchText, setSearchText] = useState("");
  const [language, setLanguage] = useState("pt");
  const [results, setResults] = useState<WordResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Dependency injected locally to avoid Singletons
  const dictionaryClient: IDictionaryClient = new DicioClient();

  useEffect(() => {
    async function loadData() {
      if (searchText.length < 2) {
        setResults([]);
        return;
      }
      
      setIsLoading(true);
      if (language === "pt") {
        const data = await dictionaryClient.fetchWordData(searchText);
        setResults(data);
      }
      setIsLoading(false);
    }

    // Debounce to prevent unnecessary requests while typing
    const timeoutId = setTimeout(() => loadData(), 500);
    return () => clearTimeout(timeoutId);
  }, [searchText, language]);

  return (
    <List
      isLoading={isLoading}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search word..."
      searchBarAccessory={
        <List.Dropdown tooltip="Language" defaultValue="pt" onChange={setLanguage}>
          <List.Dropdown.Item title="Português" value="pt" />
          <List.Dropdown.Item title="English" value="en" />
        </List.Dropdown>
      }
    >
      <List.Section title={searchText ? `Results for: ${searchText}` : "Waiting for input..."}>
        {results.map((item, index) => (
          <List.Item
            key={index}
            icon={{ value: getIconForType(item.type), tooltip: getTooltip(item.type) }}
            title={item.term}
            subtitle={item.context || ""}
            actions={
              <ActionPanel>
                <Action.CopyToClipboard title="Copy Word" content={item.term} />
                {item.context && <Action.CopyToClipboard title="Copy Meaning" content={item.context} />}
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}

// --- Helpers ---
function getIconForType(type: string) {
  switch (type) {
    case "synonym": return Icon.CheckCircle;
    case "antonym": return Icon.XMarkCircle;
    case "rhyme": return Icon.Music;
    default: return Icon.Dot;
  }
}

function getTooltip(type: string) {
  switch (type) {
    case "synonym": return "Sinônimo";
    case "antonym": return "Antônimo";
    case "rhyme": return "Rima";
    default: return "";
  }
}