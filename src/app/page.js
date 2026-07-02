import DataProviderGeneric from "../framework/DataProviderGeneric";
import { renderNode } from "../framework/PostRenderer";
import post from "../content/post.json";
import data from "../content/data.json";
import { WordGameExtensions } from "../platform/client";

export default function Home() {
  return (
    <div className="App">
      <WordGameExtensions>
        <DataProviderGeneric schema={data}>
            {renderNode(post)}
        </DataProviderGeneric>
      </WordGameExtensions>
    </div>
  );
}
