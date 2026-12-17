#include <algorithm>
#include <cctype>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

using namespace std;

namespace {
string lower(string value) {
    transform(value.begin(), value.end(), value.begin(),
        [](unsigned char c) { return static_cast<char>(tolower(c)); });
    return value;
}

vector<string> tokenize(const string& input) {
    istringstream stream(input);
    vector<string> tokens;
    string token;
    while (stream >> token) tokens.push_back(lower(token));
    return tokens;
}

bool operand(const string& value) {
    if (value.empty()) return false;
    if (all_of(value.begin(), value.end(),
        [](unsigned char c) { return isdigit(c); })) return true;
    return (isalpha(static_cast<unsigned char>(value[0])) || value[0] == '_') &&
        all_of(value.begin() + 1, value.end(), [](unsigned char c) {
            return isalnum(c) || c == '_';
        });
}

string join(const vector<string>& tokens, size_t first, size_t last) {
    string result;
    for (size_t i = first; i < last; ++i) {
        if (!result.empty()) result += " ";
        result += tokens[i];
    }
    return result;
}

string quoted(const string& value) {
    string out = "\"";
    for (char c : value) {
        if (c == '\\' || c == '"') out += '\\';
        if (c == '\n') out += "\\n";
        else out += c;
    }
    return out + "\"";
}

bool translate(const vector<string>& t, string& code, string& error) {
    if (t.empty()) {
        error = "Enter a command.";
        return false;
    }

    // add A and B | A aur B add karo
    if ((t.size() == 4 && t[0] == "add" && t[2] == "and") ||
        (t.size() == 5 && t[1] == "aur" && t[3] == "add" && t[4] == "karo")) {
        const string a = t[0] == "add" ? t[1] : t[0];
        const string b = t[0] == "add" ? t[3] : t[2];
        if (!operand(a) || !operand(b)) {
            error = "Addition needs two valid operands.";
            return false;
        }
        code = "int sum = " + a + " + " + b + ";";
        return true;
    }

    // subtract A from B
    if (t.size() == 4 && t[0] == "subtract" && t[2] == "from") {
        if (!operand(t[1]) || !operand(t[3])) {
            error = "Subtraction needs two valid operands.";
            return false;
        }
        code = "int result = " + t[3] + " - " + t[1] + ";";
        return true;
    }

    // set NAME to VALUE | NAME ko VALUE set karo
    if (t.size() == 4 && t[0] == "set" && t[2] == "to") {
        if (!operand(t[1]) || !operand(t[3])) {
            error = "Assignment needs a valid name and value.";
            return false;
        }
        code = t[1] + " = " + t[3] + ";";
        return true;
    }
    if (t.size() == 5 && t[1] == "ko" && t[3] == "set" && t[4] == "karo") {
        if (!operand(t[0]) || !operand(t[2])) {
            error = "Assignment needs a valid name and value.";
            return false;
        }
        code = t[0] + " = " + t[2] + ";";
        return true;
    }

    // print TEXT | TEXT print karo
    if (t[0] == "print" && t.size() > 1) {
        code = "cout << " + quoted(join(t, 1, t.size())) + " << endl;";
        return true;
    }
    if (t.size() >= 3 && t[t.size() - 2] == "print" && t.back() == "karo") {
        code = "cout << " + quoted(join(t, 0, t.size() - 2)) + " << endl;";
        return true;
    }

    error = "Unsupported command. Check the examples in README.md.";
    return false;
}
}

int main() {
    cout << "Bilingual Mini Language (English + Roman Urdu)\n";
    cout << "Enter 'exit' to quit.\n";

    string line;
    while (true) {
        cout << "\nlang> ";
        if (!getline(cin, line)) break;
        if (lower(line) == "exit") break;

        string code, error;
        if (translate(tokenize(line), code, error))
            cout << "Generated code:\n" << code << '\n';
        else
            cout << "Error: " << error << '\n';
    }
    return 0;
}
