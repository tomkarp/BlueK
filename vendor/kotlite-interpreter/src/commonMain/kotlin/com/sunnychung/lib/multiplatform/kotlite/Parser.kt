package com.sunnychung.lib.multiplatform.kotlite
import com.sunnychung.lib.multiplatform.kotlite.model.SuperReferenceNode


import com.sunnychung.lib.multiplatform.kotlite.error.ExpectTokenMismatchException
import com.sunnychung.lib.multiplatform.kotlite.error.ParseException
import com.sunnychung.lib.multiplatform.kotlite.error.SemanticException
import com.sunnychung.lib.multiplatform.kotlite.error.UnexpectedTokenException
import com.sunnychung.lib.multiplatform.kotlite.extension.removeAfterIndex
import com.sunnychung.lib.multiplatform.kotlite.lexer.Lexer
import com.sunnychung.lib.multiplatform.kotlite.model.IntegerNode
import com.sunnychung.lib.multiplatform.kotlite.model.ASTNode
import com.sunnychung.lib.multiplatform.kotlite.model.AsOpNode
import com.sunnychung.lib.multiplatform.kotlite.model.AssignmentNode
import com.sunnychung.lib.multiplatform.kotlite.model.BinaryOpNode
import com.sunnychung.lib.multiplatform.kotlite.model.BlockNode
import com.sunnychung.lib.multiplatform.kotlite.model.BooleanNode
import com.sunnychung.lib.multiplatform.kotlite.model.BreakNode
import com.sunnychung.lib.multiplatform.kotlite.model.CatchNode
import com.sunnychung.lib.multiplatform.kotlite.model.CharNode
import com.sunnychung.lib.multiplatform.kotlite.model.ClassDeclarationNode
import com.sunnychung.lib.multiplatform.kotlite.model.ClassInstanceInitializerNode
import com.sunnychung.lib.multiplatform.kotlite.model.ClassMemberReferenceNode
import com.sunnychung.lib.multiplatform.kotlite.model.ClassModifier
import com.sunnychung.lib.multiplatform.kotlite.model.DestructuringDeclarationNode
import com.sunnychung.lib.multiplatform.kotlite.extension.emptyToNull
import com.sunnychung.lib.multiplatform.kotlite.model.ClassParameterNode
import com.sunnychung.lib.multiplatform.kotlite.model.ClassSecondaryConstructorNode
import com.sunnychung.lib.multiplatform.kotlite.model.ClassPrimaryConstructorNode
import com.sunnychung.lib.multiplatform.kotlite.model.ContinueNode
import com.sunnychung.lib.multiplatform.kotlite.model.DoWhileNode
import com.sunnychung.lib.multiplatform.kotlite.model.DoubleNode
import com.sunnychung.lib.multiplatform.kotlite.model.ElvisOpNode
import com.sunnychung.lib.multiplatform.kotlite.model.EnumEntryNode
import com.sunnychung.lib.multiplatform.kotlite.model.ForNode
import com.sunnychung.lib.multiplatform.kotlite.model.FunctionBodyFormat
import com.sunnychung.lib.multiplatform.kotlite.model.FunctionCallArgumentNode
import com.sunnychung.lib.multiplatform.kotlite.model.FunctionCallNode
import com.sunnychung.lib.multiplatform.kotlite.model.FunctionDeclarationNode
import com.sunnychung.lib.multiplatform.kotlite.model.FunctionModifier
import com.sunnychung.lib.multiplatform.kotlite.model.FunctionTypeNode
import com.sunnychung.lib.multiplatform.kotlite.model.FunctionValueParameterModifier
import com.sunnychung.lib.multiplatform.kotlite.model.FunctionValueParameterNode
import com.sunnychung.lib.multiplatform.kotlite.model.IfNode
import com.sunnychung.lib.multiplatform.kotlite.model.IndexOpNode
import com.sunnychung.lib.multiplatform.kotlite.model.InfixFunctionCallNode
import com.sunnychung.lib.multiplatform.kotlite.model.LabelNode
import com.sunnychung.lib.multiplatform.kotlite.model.LambdaLiteralNode
import com.sunnychung.lib.multiplatform.kotlite.model.LongNode
import com.sunnychung.lib.multiplatform.kotlite.model.NavigationNode
import com.sunnychung.lib.multiplatform.kotlite.model.NullNode
import com.sunnychung.lib.multiplatform.kotlite.model.PropertyAccessorsNode
import com.sunnychung.lib.multiplatform.kotlite.model.PropertyDeclarationNode
import com.sunnychung.lib.multiplatform.kotlite.model.PropertyModifier
import com.sunnychung.lib.multiplatform.kotlite.model.ReturnNode
import com.sunnychung.lib.multiplatform.kotlite.model.ScopeType
import com.sunnychung.lib.multiplatform.kotlite.model.ScriptNode
import com.sunnychung.lib.multiplatform.kotlite.model.ImportDirective
import com.sunnychung.lib.multiplatform.kotlite.model.SourcePosition
import com.sunnychung.lib.multiplatform.kotlite.model.StringFieldIdentifierNode
import com.sunnychung.lib.multiplatform.kotlite.model.StringLiteralNode
import com.sunnychung.lib.multiplatform.kotlite.model.StringNode
import com.sunnychung.lib.multiplatform.kotlite.model.ThrowNode
import com.sunnychung.lib.multiplatform.kotlite.model.Token
import com.sunnychung.lib.multiplatform.kotlite.model.TokenType
import com.sunnychung.lib.multiplatform.kotlite.model.TryNode
import com.sunnychung.lib.multiplatform.kotlite.model.TypeNode
import com.sunnychung.lib.multiplatform.kotlite.model.TypeParameterNode
import com.sunnychung.lib.multiplatform.kotlite.model.UnaryOpNode
import com.sunnychung.lib.multiplatform.kotlite.model.ValueParameterDeclarationNode
import com.sunnychung.lib.multiplatform.kotlite.model.VariableReferenceNode
import com.sunnychung.lib.multiplatform.kotlite.model.WhenConditionNode
import com.sunnychung.lib.multiplatform.kotlite.model.WhenEntryNode
import com.sunnychung.lib.multiplatform.kotlite.model.WhenNode
import com.sunnychung.lib.multiplatform.kotlite.model.WhenSubjectNode
import com.sunnychung.lib.multiplatform.kotlite.model.WhileNode

val ACCEPTED_MODIFIERS = setOf(
    "open", "override", "private", "operator", "vararg", "enum", "abstract", "infix", "nullaware", "inline", "noinline", "crossinline", "const",
    "protected", "internal", "public", "lateinit", "sealed",
)

/** Visibility modifiers without effect: everything is public by default, and a BlueK project is one module (RT-80, RT-97). */
private val DEFAULT_VISIBILITY = setOf("internal", "public")

/** A class declared in a class body (RT-91); an inner one belongs to an object of its outer class (RT-92). */
data class NestedClassInfo(val isPrivate: Boolean, val isInner: Boolean)

/**
 * Reference grammar: https://kotlinlang.org/spec/syntax-and-grammar.html#grammar-rule-expression
 */
/**
 * [nestedClasses]: the nested classes of the source by their qualified names (`Liste.Knoten`),
 * with their visibility. [script] finds them in a first pass and, if there are any, parses
 * again with them, so that a simple name inside the outer class can mean the nested class
 * even before its declaration (RT-91).
 */
open class Parser(protected val lexer: Lexer, private val nestedClasses: Map<String, NestedClassInfo>? = null) {
    /** The classes whose body is being parsed, innermost last, by qualified name. */
    private val annotationImports = mutableMapOf<String, String>()
    private val enclosingClasses = mutableListOf<String>()
    private val foundNestedClasses = linkedMapOf<String, NestedClassInfo>()
    /** The type parameters of the classes parsed so far, for the outer object of an inner class. */
    private val classTypeParameters = mutableMapOf<String, List<String>>()

    internal val allTokens = mutableListOf<Token>()
    internal val tokenCharIndexes = mutableListOf<Int>()

    internal var currentToken: Token

    /**
     * Current token index
     */
    internal var tokenIndex = 0

    init {
//        log.v { "Tokens = $allTokens" }
        tokenCharIndexes += lexer.currentCursor()
        currentToken = readToken()
        tokenIndex = 0
    }

    internal fun readToken(): Token {
        if (tokenIndex + 1 < allTokens.size) {
            return allTokens[tokenIndex + 1]
        } else if (allTokens.lastOrNull()?.type == TokenType.EOF) {
            throw IndexOutOfBoundsException()
        }
        return lexer.readToken().also {
            currentToken = it
            allTokens += it
            tokenCharIndexes += lexer.currentCursor()
            ++tokenIndex
        }
    }

    private fun peekNextToken(): Token {
        val originalTokenIndex = tokenIndex
        val t = try {
            readToken()
        } catch (e: Throwable) {
            Token(TokenType.Unknown, "", lexer.makeSourcePosition())
        }
        resetTokenToIndex(originalTokenIndex)
        return t
    }

    private fun lastToken() = allTokens[tokenIndex - 1]

    internal fun resetTokenToIndex(index: Int) {
        tokenIndex = index
        currentToken = allTokens[index]
        lexer.resetCursorTo(tokenCharIndexes[index + 1]) // cursor pointing to start of next token
        // discard already read tokens, because they are invalid after changing mode
        allTokens.removeAfterIndex(index)
        tokenCharIndexes.removeAfterIndex(index + 1)
    }

    private fun switchMode(mode: Lexer.Mode) {
        lexer.switchToMode(mode)
    }

    private fun exitMode() {
        lexer.switchToPreviousMode()
    }

    fun eat(tokenType: TokenType): Token {
        if (currentToken.type != tokenType) throw ExpectTokenMismatchException("$tokenType", currentToken.position, missingToken = currentToken.type == TokenType.EOF)
        log.v { "ate $tokenType: ${currentToken.value}" }
        val t = currentToken
        if (t.type != TokenType.EOF) {
            currentToken = readToken()
        }
        return t
    }

    fun eat(tokenType: TokenType, value: Any): Token {
        if (currentToken.type != tokenType || currentToken.value != value) throw ExpectTokenMismatchException("$tokenType `$value`", currentToken.position, missingToken = currentToken.type == TokenType.EOF)
        log.v { "ate $tokenType $value" }
        val t = currentToken
        currentToken = readToken()
        return t
    }

    fun isCurrentToken(type: TokenType, value: Any) =
        currentToken.type == type && currentToken.value == value

    fun currentTokenExcludingNL(isResetIndex: Boolean = true): Token {
        val originalTokenIndex = tokenIndex
        var t: Token = currentToken
        while (t.type == TokenType.NewLine) {
            t = readToken()
        }
        if (isResetIndex) {
            resetTokenToIndex(originalTokenIndex)
        }
        return t
    }

    fun isCurrentTokenLabel(): Boolean {
        val t = currentToken
        return parseAndRollback {
            try {
                val next1 = readToken()
                val next2 = readToken()

                t.type == TokenType.Identifier && next1.`is`(
                    TokenType.Symbol,
                    "@"
                ) && areTokensConsecutive(t, next1) && !areTokensConsecutive(next1, next2)
            } catch (_: Throwable) {
                false
            }
        }
    }

    fun currentTokenExcludingLabel(isResetIndex: Boolean = true): Token {
        val originalTokenIndex = tokenIndex
        var t: Token = currentToken
        while (t.type == TokenType.Identifier && peekNextToken().`is`(TokenType.Symbol, "@") && areTokensConsecutive(t, peekNextToken())) {
            readToken()
            t = readToken()
        }
        if (isResetIndex) {
            resetTokenToIndex(originalTokenIndex)
        }
        return t
    }

    fun isCurrentTokenExcludingNL(type: TokenType, value: Any): Boolean {
        val t = currentTokenExcludingNL()
        return t.type == type && t.value == value
    }

    fun isLastToken(type: TokenType, value: Any): Boolean {
        val t = lastToken()
        return t.type == type && t.value == value
    }

    fun repeatedNL() {
        while (currentToken.type == TokenType.NewLine) {
            eat(TokenType.NewLine)
        }
    }

    fun semi() {
        if (currentToken.type == TokenType.Semicolon) {
            eat(TokenType.Semicolon)
        } else {
            eat(TokenType.NewLine)
        }
        repeatedNL()
    }

    /**
     * semis:
     *     ';' | NL {';' | NL}
     */
    fun semis() {
        if (currentToken.type == TokenType.Semicolon) {
            eat(TokenType.Semicolon)
            while (currentToken.type in setOf(TokenType.Semicolon, TokenType.NewLine)) {
                eat(currentToken.type)
            }
        } else {
            eat(TokenType.NewLine)
            while (currentToken.type in setOf(TokenType.Semicolon, TokenType.NewLine)) {
                eat(currentToken.type)
            }
        }
    }

    fun isSemi(): Boolean {
        return currentToken.type in setOf(TokenType.Semicolon, TokenType.NewLine)
    }

    fun userDefinedIdentifier(): String {
        return eat(TokenType.Identifier).value as String // TODO validate not reserved words
    }

    fun label(): LabelNode {
        val identifier = eat(TokenType.Identifier)
        val at = eat(TokenType.Symbol, "@")
        if (!areTokensConsecutive(identifier, at)) {
            throw ExpectTokenMismatchException("@", identifier.position.let {
                it.copy(col = it.col + (identifier.value as String).length)
            })
        }
        repeatedNL()
        return LabelNode(position = identifier.position, label = identifier.value as String)
    }

    fun <T> tryParse(operation: () -> T): T? {
        val originalIndex = tokenIndex
        val modeStackLastIndex = lexer.mode.lastIndex
        return try {
            operation()
        } catch (_: ParseException) {
            resetTokenToIndex(originalIndex)
            lexer.mode.removeAfterIndex(modeStackLastIndex)
            null
        }
    }

    fun <T> parseAndRollback(operation: () -> T): T {
        val originalIndex = tokenIndex
        val modeStackLastIndex = lexer.mode.lastIndex
        return try {
            operation()
        } finally {
            resetTokenToIndex(originalIndex)
            lexer.mode.removeAfterIndex(modeStackLastIndex)
        }
    }

    fun parenthesizedExpression(): ASTNode {
        eat(TokenType.Operator, "(")
        repeatedNL()
        requireOperand()
        val node = expression()
        eat(TokenType.Operator, ")")
        return node
    }

    /**
     * unaryPrefix:
     *     annotation
     *     | label
     *     | (prefixUnaryOperator {NL})
     */
    fun unaryPrefix(): ASTNode? { // TODO complete
        if (currentToken.type == TokenType.Operator && currentToken.value in setOf("++", "--", "-", "+", "!")) {
            val t = eat(TokenType.Operator)
            return when (t.value) {
                "++", "--" -> UnaryOpNode(position = t.position, operator = "pre${t.value}", node = null)
                else -> UnaryOpNode(position = t.position, operator = t.value as String, node = null)
            }
        } else if (isCurrentTokenLabel()) {
            return label()
        }
        return null
    }

    /**
     *
     * prefixUnaryExpression:
     *     {unaryPrefix} postfixUnaryExpression
     *
     */
    fun prefixUnaryExpression(): ASTNode {
        val nodes = mutableListOf<UnaryOpNode>()
        var label: LabelNode? = null
        do {
            val curr = unaryPrefix()
            if (curr is UnaryOpNode) {
                if (nodes.isNotEmpty()) {
                    nodes.last().node = curr
                }
                nodes += curr
            } else if (curr is LabelNode) {
                label = curr
            }
        } while (curr != null)
        if (nodes.isNotEmpty()) requireOperand()
        val expr = postfixUnaryExpression(label = label)
        if (nodes.isNotEmpty()) {
            nodes.last().node = expr
            return nodes.first()
        } else {
            return expr
        }
    }

    /**
     * postfixUnaryExpression:
     *     primaryExpression {postfixUnarySuffix}
     */
    fun postfixUnaryExpression(label: LabelNode? = null): ASTNode {
        var result = primaryExpression(label) // TODO complete expression
        while (currentTokenExcludingNL().type in setOf(TokenType.Operator, TokenType.Symbol) || isCurrentTokenLabel()) {
            val newResult = postfixUnarySuffix(result)
            if (newResult == result) break
            result = newResult
        }
        return result
    }

    /**
     * navigationSuffix:
     *     memberAccessOperator {NL} (simpleIdentifier | parenthesizedExpression | 'class')
     *
     * memberAccessOperator:
     *     ({NL} '.')
     *     | ({NL} safeNav)
     *     | '::'
     *
     * safeNav:
     *     QUEST_NO_WS '.'
     *
     * QUEST_NO_WS:
     *     '?'
     *
     */
    fun navigationSuffix(subject: ASTNode): NavigationNode {
        repeatedNL()
        val operator = eat(TokenType.Operator)
        if (operator.value !in setOf(".", "?.")) {
            throw UnexpectedTokenException(operator)
        }
        repeatedNL()
        val memberExpression = if (isCurrentToken(TokenType.Operator, "(")) {
            /*
                Use case: https://discuss.kotlinlang.org/t/how-is-parser-able-to-process-function-calls-on-objects-like-a-foo/25579/7

                fun getMember() : Int.() -> Int = { this + 1 }

                fun main() {
                    println(42.(getMember())())
                }

                This will only be supported AFTER lambda is supported
             */
            throw UnsupportedOperationException("Lambda is not supported")
//            parenthesizedExpression()
        } else {
            val t = eat(TokenType.Identifier)
            ClassMemberReferenceNode(position = t.position, t.value as String) // any better node?
        }
        return NavigationNode(operator.position, subject, operator.value as String, memberExpression)
    }

    /**
     * indexingSuffix:
     *     '['
     *     {NL}
     *     expression
     *     {{NL} ',' {NL} expression}
     *     [{NL} ',']
     *     {NL}
     *     ']'
     */
    fun indexingSuffix(subject: ASTNode): IndexOpNode {
        val expressions = mutableListOf<ASTNode>()
        var hasEatenComma = false
        val t = eat(TokenType.Operator, "[")
        repeatedNL()
        expressions += expression()
        repeatedNL()
        if (isCurrentToken(TokenType.Symbol, ",")) {
            eat(TokenType.Symbol, ",")
            hasEatenComma = true
            repeatedNL()
        }
        while (!isCurrentToken(TokenType.Operator, "]")) {
            if (!hasEatenComma) throw ExpectTokenMismatchException(", ", currentToken.position)
            expressions += expression()
            hasEatenComma = false
            repeatedNL()
            if (isCurrentToken(TokenType.Symbol, ",")) {
                eat(TokenType.Symbol, ",")
                hasEatenComma = true
                repeatedNL()
            }
        }
        eat(TokenType.Operator, "]")
        return IndexOpNode(position = t.position, subject = subject, arguments = expressions)
    }

    /**
     * postfixUnarySuffix:
     *     postfixUnaryOperator
     *     | typeArguments
     *     | callSuffix
     *     | indexingSuffix
     *     | navigationSuffix
     */
    fun postfixUnarySuffix(subject: ASTNode): ASTNode {
        if (isCurrentTokenLabel()) return callSuffix(subject)
        val originalTokenIndex = tokenIndex
        val t = currentToken
        when (val op = t.value as? String) { // TODO complete
            "[" -> return indexingSuffix(subject)
            "++", "--" -> { eat(TokenType.Operator, op); return UnaryOpNode(t.position, subject, "post$op") }
            "!" -> { // this rule prevents conflict with consecutive boolean "Not" operators
                val nextToken = peekNextToken()
                if (nextToken.type == TokenType.Operator && nextToken.value == "!") {
                    eat(TokenType.Operator, op)
                    eat(TokenType.Operator, op)
                    return UnaryOpNode(t.position, subject, "!!")
                }
            }
            "(", "{", "<" -> try {
                return callSuffix(subject)
            } catch (_: ParseException) {
                resetTokenToIndex(originalTokenIndex)
            }
        }
        if (isCurrentTokenLabel()) {
            return callSuffix(subject)
        }
        when (currentTokenExcludingNL().value) {
            ".", "?." -> return navigationSuffix(subject).let { nestedClassReference(it) ?: it }
        }
        return subject
    }

    /**
     * callSuffix:
     *     [typeArguments] (([valueArguments] annotatedLambda) | valueArguments)
     */
    fun callSuffix(subject: ASTNode): FunctionCallNode {
        val position = currentToken.position
        val arguments = mutableListOf<FunctionCallArgumentNode>()
        val typeArguments = if (isCurrentToken(TokenType.Operator, "<")) {
            typeArguments()
        } else emptyList()
        if (isCurrentToken(TokenType.Operator, "(")) {
            arguments += valueArguments()
        }
        val label = if (isCurrentTokenLabel()) {
            label()
        } else null
        if (isCurrentToken(TokenType.Symbol, "{")) {
            val lambda = lambdaLiteral(label)
            arguments += FunctionCallArgumentNode(
                position = lambda.position,
                index = arguments.size,
                value = lambda
            )
        } else if (label != null) {
            throw ExpectTokenMismatchException("{", currentToken.position)
        }
        // An inner class gets its outer object as hidden first argument (RT-92).
        val innerClass = (subject as? VariableReferenceNode)?.variableName?.takeIf { nestedClasses?.get(it)?.isInner == true }
        if (innerClass != null) {
            val shifted = arguments.map { it.copy(index = it.index + 1) }
            arguments.clear()
            arguments += FunctionCallArgumentNode(position, 0, value = outerObjectReference(innerClass, subject.position))
            arguments += shifted
        }
        return FunctionCallNode(
            function = subject,
            arguments = arguments,
            declaredTypeArguments = typeArguments,
            position = position
        )
    }

    /**
     * valueArguments:
     *     '(' {NL} [valueArgument {{NL} ',' {NL} valueArgument} [{NL} ','] {NL}] ')'
     *
     */
    fun valueArguments(): List<FunctionCallArgumentNode> {
        val arguments = mutableListOf<FunctionCallArgumentNode>()
        var isLastTokenComma = false
        eat(TokenType.Operator, "(")
        repeatedNL()
        while (!isCurrentToken(TokenType.Operator, ")")) {
            if (arguments.isNotEmpty()) {
                if (!isLastTokenComma) throw UnexpectedTokenException(currentToken)
            }
            arguments += valueArgument(index = arguments.size)
            repeatedNL()
            isLastTokenComma = false
            if (isCurrentToken(TokenType.Symbol, ",")) {
                eat(TokenType.Symbol, ",")
                repeatedNL()
                isLastTokenComma = true
            }
        }
        eat(TokenType.Operator, ")")
        return arguments
    }

    /**
     * valueArgument:
     *     [annotation]
     *     {NL}
     *     [simpleIdentifier {NL} '=' {NL}]
     *     ['*']
     *     {NL}
     *     expression
     */
    fun valueArgument(index: Int): FunctionCallArgumentNode {
        repeatedNL()
        val t = currentToken
        val name = if (peekNextToken().type == TokenType.Symbol && peekNextToken().value == "=") {
            val name = userDefinedIdentifier()
            eat(TokenType.Symbol, "=")
            repeatedNL()
            name
        } else null
        repeatedNL()
        val value = expression()
        return FunctionCallArgumentNode(position = t.position, index = index, name = name, value = value)
    }

    /**
     * assignableExpression:
     *     prefixUnaryExpression
     *     | parenthesizedAssignableExpression
     */
    fun assignableExpression(): ASTNode {
        val currentToken = currentToken
        when (currentToken.type) {
            TokenType.Operator -> {
                if (currentToken.value == "(") {
                    return parenthesizedExpression()
                }
            }
            else -> return prefixUnaryExpression()
        }
        throw UnexpectedTokenException(currentToken)
    }

    /**
     * ifExpression:
     *     'if'
     *     {NL}
     *     '('
     *     {NL}
     *     expression
     *     {NL}
     *     ')'
     *     {NL}
     *     (controlStructureBody | ([controlStructureBody] {NL} [';'] {NL} 'else' {NL} (controlStructureBody | ';')) | ';')
     *
     */
    fun ifExpression(): ASTNode {
        val t = eat(TokenType.Identifier, "if")
        repeatedNL()
        eat(TokenType.Operator, "(")
        repeatedNL()
        val conditionPosition = currentToken.position
        val condition = expression()
        repeatedNL()
        eat(TokenType.Operator, ")")
        repeatedNL()
        val trueBlock = if (isCurrentToken(TokenType.Semicolon, ";") || isCurrentToken(TokenType.Identifier, "else")) {
            null
        } else {
            controlStructureBody(ScopeType.If)
        }
        val beforeSemicolon = tokenIndex
        var hasEatSemicolonAfterCondition = if (isCurrentToken(TokenType.Semicolon, ";")) {
            eat(TokenType.Semicolon, ";")
            true
        } else false
        val falseBlock = if (isCurrentTokenExcludingNL(TokenType.Identifier, "else")) {
            repeatedNL()
            eat(TokenType.Identifier, "else")
            repeatedNL()
            if (isCurrentToken(TokenType.Semicolon, ";")) {
                eat(TokenType.Semicolon, ";")
                null
            } else {
                controlStructureBody(ScopeType.If)
            }
        } else null
        if (trueBlock != null && falseBlock == null && hasEatSemicolonAfterCondition) {
            // Keep the separator for statements() when it does not introduce else.
            resetTokenToIndex(beforeSemicolon)
        }
        if (trueBlock == null && falseBlock == null) {
            if (!hasEatSemicolonAfterCondition) throw ExpectTokenMismatchException(";", lastToken().position)
        }
        return IfNode(position = t.position, condition = condition, trueBlock = trueBlock, falseBlock = falseBlock)
            .also { it.conditionPosition = conditionPosition }
    }

    fun stringContentOrExpression(addNode: (ASTNode) -> Unit) {
        when (currentToken.type) {
            TokenType.StringLiteral -> {
                val t = eat(TokenType.StringLiteral)
                addNode(StringLiteralNode(t.position, t.value as String))
            }
            TokenType.StringFieldIdentifier -> {
                val t = eat(TokenType.StringFieldIdentifier)
                addNode(StringFieldIdentifierNode(t.position, t.value as String))
            }
            TokenType.Symbol -> {
                if (currentToken.value == "\${") {
                    switchMode(Lexer.Mode.Main)
                    eat(TokenType.Symbol, "\${")
                    repeatedNL()
                    addNode(expression())
                    repeatedNL()
                    exitMode() // switch mode before reading next token
                    eat(TokenType.Symbol, "}")
                } else {
                    throw UnexpectedTokenException(currentToken)
                }
            }
            else -> throw UnexpectedTokenException(currentToken)
        }
    }

    /**
     *
     * lineStringLiteral:
     *     '"' {lineStringContent | lineStringExpression} '"'
     *
     * lineStringContent:
     *     LineStrText
     *     | LineStrEscapedChar
     *     | LineStrRef
     *
     * lineStringExpression:
     *     '${'
     *     {NL}
     *     expression
     *     {NL}
     *     '}'
     *
     */
    fun lineStringLiteral(): ASTNode {
        val nodes = mutableListOf<ASTNode>()
        switchMode(Lexer.Mode.QuotedString) // switch mode before reading next token
        val t = eat(TokenType.Symbol, "\"")
        while (!isCurrentToken(TokenType.Symbol, "\"")) {
            stringContentOrExpression { nodes += it }
        }
        exitMode()
        eat(TokenType.Symbol, "\"")
        return StringNode(t.position, nodes)
    }

    /**
     * multiLineStringLiteral:
     *     '"""' {multiLineStringContent | multiLineStringExpression | '"'} TRIPLE_QUOTE_CLOSE
     *
     * multiLineStringContent:
     *     MultiLineStrText
     *     | '"'
     *     | MultiLineStrRef
     *
     * multiLineStringExpression:
     *     '${'
     *     {NL}
     *     expression
     *     {NL}
     *     '}'
     */
    fun multiLineStringLiteral(): ASTNode {
        val nodes = mutableListOf<ASTNode>()
        switchMode(Lexer.Mode.MultilineString) // switch mode before reading next token
        val t = eat(TokenType.Symbol, "\"\"\"")
        while (!isCurrentToken(TokenType.Symbol, "\"\"\"")) {
            stringContentOrExpression { nodes += it }
        }
        exitMode()
        eat(TokenType.Symbol, "\"\"\"")
        return StringNode(t.position, nodes)
    }

    /**
     * stringLiteral:
     *     lineStringLiteral
     *     | multiLineStringLiteral
     *
     */
    fun stringLiteral(): ASTNode {
        if (currentToken.type != TokenType.Symbol) throw UnexpectedTokenException(currentToken)
        return when (currentToken.value) {
            "\"" -> lineStringLiteral()
            "\"\"\"" -> multiLineStringLiteral()
            else -> throw UnexpectedTokenException(currentToken)
        }
    }

    /**
     * lambdaLiteral:
     *     '{'
     *     {NL}
     *     [[lambdaParameters] {NL} '->' {NL}]
     *     statements
     *     {NL}
     *     '}'
     *
     * lambdaParameters:
     *     lambdaParameter {{NL} ',' {NL} lambdaParameter} [{NL} ',']
     *
     * lambdaParameter:
     *     variableDeclaration
     *     | (multiVariableDeclaration [{NL} ':' {NL} type])
     *
     */
    fun lambdaLiteral(label: LabelNode? = null): LambdaLiteralNode {
        val parameters = mutableListOf<FunctionValueParameterNode>()
        val destructuredParameters = mutableListOf<Triple<SourcePosition, String, List<Pair<String, TypeNode?>?>>>()

        val position = eat(TokenType.Symbol, "{").position
        repeatedNL()

        val originalIndex = tokenIndex
        val modeStackLastIndex = lexer.mode.lastIndex
        try {
            var hasEatenComma = false
            while (!isCurrentTokenExcludingNL(TokenType.Symbol, "->")) {
                if (parameters.isNotEmpty() && !hasEatenComma) {
                    throw ExpectTokenMismatchException(",", currentToken.position)
                }
                val t = currentToken
                // `{ (key, value) -> }`: a hidden parameter, destructured at the start of the body (RT-65).
                val components = if (isCurrentToken(TokenType.Operator, "(")) destructuringComponents() else null
                val (name, type) = if (components != null) destructuringName(t.position) to null else variableDeclaration()
                if (components != null) destructuredParameters += Triple(t.position, name, components)
                parameters += FunctionValueParameterNode(
                    position = t.position,
                    name = name,
                    declaredType = type,
                    modifiers = emptySet(),
                    defaultValue = null,
                )
                if (isCurrentTokenExcludingNL(TokenType.Symbol, ",")) {
                    repeatedNL()
                    eat(TokenType.Symbol, ",")
                    repeatedNL()
                    hasEatenComma = true
                }
            }
            eat(TokenType.Symbol, "->")
            repeatedNL()
        } catch (_: ParseException) {
            resetTokenToIndex(originalIndex)
            lexer.mode.removeAfterIndex(modeStackLastIndex)
            parameters.clear()
            destructuredParameters.clear()
        }

        val statements = destructuredParameters.flatMap { (position, name, components) ->
            componentDeclarations(position, name, components, isMutable = false)
        } + statements()

        repeatedNL()
        eat(TokenType.Symbol, "}")

        return LambdaLiteralNode(
            position = position,
            declaredValueParameters = parameters,
            body = BlockNode(statements, position, ScopeType.FunctionBlock, FunctionBodyFormat.Lambda),
            label = label,
        )
    }

    /**
     *
     * functionLiteral:
     *     lambdaLiteral
     *     | anonymousFunction
     *
     */
    fun functionLiteral(label: LabelNode? = null) = lambdaLiteral(label = label)

    /**
     * catchBlock:
     *     'catch'
     *     {NL}
     *     '('
     *     {annotation}
     *     simpleIdentifier
     *     ':'
     *     type
     *     [{NL} ',']
     *     ')'
     *     {NL}
     *     block
     *
     */
    fun catchBlock(): CatchNode {
        val t = eat(TokenType.Identifier, "catch")
        repeatedNL()
        eat(TokenType.Operator, "(")
        val valueName = userDefinedIdentifier()
        eat(TokenType.Symbol, ":")
        val type = type(isTryParenthesizedType = false)
        eat(TokenType.Operator, ")")
        repeatedNL()
        val catchBlock = block(ScopeType.Catch)
        return CatchNode(position = t.position, valueName = valueName, catchType = type, block = catchBlock)
    }

    /**
     * finallyBlock:
     *     'finally' {NL} block
     *
     */
    fun finallyBlock(): BlockNode {
        eat(TokenType.Identifier, "finally")
        repeatedNL()
        return block(ScopeType.Finally)
    }

    /**
     * tryExpression:
     *     'try' {NL} block (
     *         ( ({NL} catchBlock {{NL} catchBlock}) [{NL} finallyBlock] )
     *         |
     *         ({NL} finallyBlock)
     *     )
     *
     */
    fun tryExpression(): TryNode {
        val t = eat(TokenType.Identifier, "try")
        repeatedNL()
        val mainBlock = block(ScopeType.Try)
        repeatedNL()
        val catchNodes = mutableListOf<CatchNode>()
        if (currentToken.`is`(TokenType.Identifier, "catch")) {
            while (currentTokenExcludingNL().`is`(TokenType.Identifier, "catch")) {
                repeatedNL()
                catchNodes += catchBlock()
            }
        } else {
            if (!currentToken.`is`(TokenType.Identifier, "finally")) {
                throw ExpectTokenMismatchException("catch / finally", currentToken.position)
            }
        }
        val finallyBlock = if (currentTokenExcludingNL().`is`(TokenType.Identifier, "finally")) {
            repeatedNL()
            finallyBlock()
        } else null
        return TryNode(
            position = t.position,
            mainBlock = mainBlock,
            catchBlocks = catchNodes,
            finallyBlock = finallyBlock,
        )
    }

    /**
     * whenSubject:
     *     '(' [{annotation} {NL} 'val' {NL} variableDeclaration {NL} '=' {NL}] expression ')'
     *
     */
    fun whenSubject(): WhenSubjectNode {
        val t = eat(TokenType.Operator, "(")
        var valueDeclaration: Pair<String, TypeNode?>? = null
        repeatedNL()
        if (currentToken.`is`(TokenType.Identifier, "val")) {
            eat(TokenType.Identifier, "val")
            repeatedNL()
            valueDeclaration = variableDeclaration()
            repeatedNL()
            eat(TokenType.Symbol, "=")
            repeatedNL()
        }
        val expr = expression()
        repeatedNL()
        eat(TokenType.Operator, ")")
        return WhenSubjectNode(
            position = t.position,
            valueName = valueDeclaration?.first,
            declaredType = valueDeclaration?.second,
            value = expr,
        )
    }

    /**
     * whenCondition:
     *     expression
     *     | rangeTest
     *     | typeTest
     *
     * rangeTest:
     *     inOperator {NL} expression
     *
     * typeTest:
     *     isOperator {NL} type
     *
     */
    fun whenCondition(): WhenConditionNode {
        // TODO: rangeTest
        if (
            currentToken.`is`(TokenType.Identifier, "is")
            || (currentToken.`is`(TokenType.Operator, "!") && peekNextToken().`is`(TokenType.Identifier, "is"))
        ) {
            val isNegate = if (currentToken.`is`(TokenType.Operator, "!")) {
                eat(TokenType.Operator, "!")
                true
            } else {
                false
            }
            val t = eat(TokenType.Identifier, "is")
            repeatedNL()
            val type = type()
            return WhenConditionNode(
                position = t.position,
                testType = WhenConditionNode.TestType.TypeTest,
                isNegateResult = isNegate,
                expression = type,
            )
        } else if (
            currentToken.`is`(TokenType.Identifier, "in")
            || (currentToken.`is`(TokenType.Operator, "!") && peekNextToken().`is`(TokenType.Identifier, "in"))
        ) {
            val isNegate = if (currentToken.`is`(TokenType.Operator, "!")) {
                eat(TokenType.Operator, "!")
                true
            } else {
                false
            }
            val t = eat(TokenType.Identifier, "in")
            repeatedNL()
            val expr = expression()
            return WhenConditionNode(
                position = t.position,
                testType = WhenConditionNode.TestType.RangeTest,
                isNegateResult = isNegate,
                expression = expr,
            )
        } else {
            val t = currentToken
            val expr = expression()
            return WhenConditionNode(
                position = t.position,
                testType = WhenConditionNode.TestType.Regular,
                isNegateResult = false,
                expression = expr,
            )
        }
    }

    /**
     *
     * whenEntry:
     *     (whenCondition {{NL} ',' {NL} whenCondition} [{NL} ','] {NL} '->' {NL} controlStructureBody [semi])
     *     | ('else' {NL} '->' {NL} controlStructureBody [semi])
     *
     */
    fun whenEntry(): WhenEntryNode {
        val t = currentToken
        val conditions = if (t.`is`(TokenType.Identifier, "else")) {
            eat(TokenType.Identifier, "else")
            repeatedNL()
            eat(TokenType.Symbol, "->")
            repeatedNL()
            emptyList()
        } else {
            buildList {
                var hasComma = false
                do {
                    if (isNotEmpty() && !hasComma) {
                        throw ExpectTokenMismatchException(",", currentToken.position)
                    }
                    add(whenCondition())
                    repeatedNL()
                    hasComma = false
                    if (currentToken.`is`(TokenType.Symbol, ",")) {
                        eat(TokenType.Symbol, ",")
                        repeatedNL()
                        hasComma = true
                    }
                } while (!isCurrentToken(TokenType.Symbol, "->"))
                eat(TokenType.Symbol, "->")
                repeatedNL()
            }
        }
        repeatedNL()
        val body = controlStructureBody(ScopeType.WhenBody)
        if (isSemi()) {
            semi()
        }
        return WhenEntryNode(
            position = t.position,
            conditions = conditions,
            body = body,
        )
    }

    /**
     * whenExpression:
     *     'when'
     *     {NL}
     *     [whenSubject]
     *     {NL}
     *     '{'
     *     {NL}
     *     {whenEntry {NL}}
     *     {NL}
     *     '}'
     */
    fun whenExpression(): WhenNode {
        val t = eat(TokenType.Identifier, "when")
        repeatedNL()
        val subject = if (currentToken.`is`(TokenType.Operator, "(")) {
            whenSubject().also { repeatedNL() }
        } else null
        eat(TokenType.Symbol, "{")
        repeatedNL()
        val entries = mutableListOf<WhenEntryNode>()
        while (!isCurrentTokenExcludingNL(TokenType.Symbol, "}")) {
            entries += whenEntry()
            repeatedNL()
        }
        eat(TokenType.Symbol, "}")
        return WhenNode(
            position = t.position,
            subject = subject,
            entries = entries,
        )
    }

    /**
     * primaryExpression:
     *     parenthesizedExpression
     *     | simpleIdentifier
     *     | literalConstant
     *     | stringLiteral
     *     | callableReference
     *     | functionLiteral
     *     | objectLiteral
     *     | collectionLiteral
     *     | thisExpression
     *     | superExpression
     *     | ifExpression
     *     | whenExpression
     *     | tryExpression
     *     | jumpExpression
     */
    /** `::` right after [before] (or at the current token if null). */
    private fun isFunctionReferenceAhead(before: Token?): Boolean {
        val first = currentToken
        if (!first.`is`(TokenType.Symbol, ":")) return false
        val second = peekNextToken()
        return second.`is`(TokenType.Symbol, ":") && areTokensConsecutive(first, second) &&
            (before == null || areTokensConsecutive(before, first))
    }

    /**
     * `::f`, `Typ::f` or `objekt::f` (RT-89): a lambda whose body the analyzer builds from the
     * expected function type, e.g. `liste.map(::quadrat)`, `forEach(::println)`, `map(String::length)`.
     */
    private fun functionReference(receiver: Token?): LambdaLiteralNode {
        val position = (receiver ?: currentToken).position
        eat(TokenType.Symbol, ":")
        eat(TokenType.Symbol, ":")
        val name = eat(TokenType.Identifier).value as String
        val placeholder: MutableList<ASTNode> = mutableListOf(VariableReferenceNode(position, name))
        return LambdaLiteralNode(
            position = position,
            declaredValueParameters = emptyList(),
            body = BlockNode(placeholder, position, ScopeType.FunctionBlock, FunctionBodyFormat.Lambda),
            label = null,
            referenceReceiver = receiver?.value as String?,
            referenceName = name,
        )
    }

    /**
     * Inside a class, the simple name of one of its nested classes, or of a class nested in an
     * enclosing class, means that class: `Knoten` in `Liste` is `Liste.Knoten` (RT-91).
     */
    private fun nestedClassName(name: String): String {
        val known = nestedClasses ?: return name
        val first = name.substringBefore('.')
        for (index in enclosingClasses.indices.reversed()) {
            val qualified = "${enclosingClasses[index]}.$first"
            if (qualified in known) return qualified + name.substring(first.length)
        }
        return name
    }

    /** `Liste.Knoten` names a nested class; a private one only inside its outer class (RT-91). */
    private fun nestedClassReference(navigation: NavigationNode): VariableReferenceNode? {
        val known = nestedClasses ?: return null
        val subject = navigation.subject as? VariableReferenceNode ?: return null
        val member = navigation.member as? ClassMemberReferenceNode ?: return null
        if (navigation.operator != ".") return null
        val name = "${subject.variableName}.${member.name}"
        val info = known[name] ?: return null
        checkNestedClassAccess(name, info, member.position)
        return VariableReferenceNode(subject.position, name)
    }

    private fun checkNestedClassAccess(name: String, info: NestedClassInfo, position: SourcePosition) {
        val outer = name.substringBeforeLast('.')
        if (info.isPrivate && enclosingClasses.none { it == outer || it.startsWith("$outer.") }) {
            throw SemanticException(position, "Cannot access '${name.substringAfterLast('.')}': it is private in '$outer'")
        }
    }

    /**
     * The outer object for creating inner class [name] here (RT-92): `this` in its outer class,
     * the outer object of the inner class whose code this is otherwise. Like Kotlin, only code of
     * the outer class and of its inner classes has one.
     */
    private fun outerObjectReference(name: String, position: SourcePosition): VariableReferenceNode {
        val outer = name.substringBeforeLast('.')
        val index = enclosingClasses.lastIndexOf(outer)
        if (index < 0 || enclosingClasses.drop(index + 1).any { nestedClasses?.get(it)?.isInner == false }) {
            throw SemanticException(position, "Constructor of inner class ${name.substringAfterLast('.')} can be called only with receiver of containing class: create it in the code of $outer")
        }
        return VariableReferenceNode(position, if (index == enclosingClasses.lastIndex) "this" else "this/$outer")
    }

    /** `this@Klasse`: the object of an enclosing class, e.g. the outer object in an inner class (RT-92). */
    private fun labeledThis(thisToken: Token): VariableReferenceNode {
        eat(TokenType.Symbol, "@")
        val label = eat(TokenType.Identifier)
        val qualified = enclosingClasses.lastOrNull { it.substringAfterLast('.') == label.value }
            ?: throw SemanticException(label.position, "Unresolved label @${label.value}: BlueK supports `this@Klasse` for an enclosing class")
        return VariableReferenceNode(thisToken.position, if (qualified == enclosingClasses.last()) "this" else "this/$qualified")
    }

    fun primaryExpression(label: LabelNode? = null): ASTNode {
        val currentToken = currentToken
        if (isFunctionReferenceAhead(null)) return functionReference(null)
        when (currentToken.type) {
            TokenType.Operator -> {
                if (currentToken.value == "(") {
                    return parenthesizedExpression()
                }
            }
            TokenType.Integer -> {
                eat(TokenType.Integer)
                return IntegerNode(currentToken.position, currentToken.value as Int)
            }
            TokenType.Long -> {
                eat(TokenType.Long)
                return LongNode(currentToken.position, currentToken.value as Long)
            }
            TokenType.Double -> {
                eat(TokenType.Double)
                return DoubleNode(currentToken.position, currentToken.value as Double)
            }
            TokenType.Char -> {
                eat(TokenType.Char)
                return CharNode(currentToken.position, currentToken.value as Char)
            }
            TokenType.Identifier -> {
                when (currentToken.value) {
                    "throw", "return", "break", "continue" -> return jumpExpression()
                    "if" -> return ifExpression()
                    "when" -> return whenExpression()
                    "try" -> return tryExpression()

                    // literal
                    "true" -> { eat(TokenType.Identifier); return BooleanNode(currentToken.position, true) }
                    "false" -> { eat(TokenType.Identifier); return BooleanNode(currentToken.position, false) }
                    "null" -> { eat(TokenType.Identifier); return NullNode }
                    "object" -> throw SemanticException(currentToken.position, "Object expressions (`object : Typ { … }`) are not supported in BlueK. Declare a class and create an instance of it instead.")
                }

                val t = eat(TokenType.Identifier)
                if (t.value == "super" && isCurrentToken(TokenType.Operator, "<")) {
                    eat(TokenType.Operator, "<")
                    val qualifier = type()
                    eat(TokenType.Operator, ">")
                    if (!isCurrentTokenExcludingNL(TokenType.Operator, ".")) throw SemanticException(t.position, "'super' is not an expression. It can only be used on the left-hand side of a dot ('.').")
                    return SuperReferenceNode(t.position, qualifier)
                }
                if (isFunctionReferenceAhead(t)) return functionReference(t)
                // `currentToken` is shadowed here by the token this expression started with.
                val next = this@Parser.currentToken
                if (t.value == "this" && next.`is`(TokenType.Symbol, "@") && peekNextToken().type == TokenType.Identifier
                    && areTokensConsecutive(t, next, peekNextToken())) {
                    return labeledThis(t)
                }
                return VariableReferenceNode(t.position, nestedClassName(t.value as String))
            }
            TokenType.Symbol -> {
                when (currentToken.value) {
                    "\"", "\"\"\"" -> return stringLiteral()
                    "{" -> return functionLiteral(label = label)
                }
            }
            // TODO other token types
            else -> Unit
        }
        throw UnexpectedTokenException(currentToken)
    }

    /**
     * disjunction:
     *     conjunction {{NL} '||' {NL} conjunction}
     */
    /** A known operator followed by a terminator cannot be a Kotlin compatibility gap. */
    private fun requireOperand() {
        if (currentToken.type == TokenType.EOF || currentToken.type == TokenType.Semicolon ||
            currentToken.`is`(TokenType.Operator, ")") || currentToken.`is`(TokenType.Symbol, "]") ||
            currentToken.`is`(TokenType.Symbol, "}") || currentToken.`is`(TokenType.Symbol, ",")) {
            throw UnexpectedTokenException(currentToken, missingOperand = true)
        }
    }

    fun disjunction(): ASTNode {
        var n = conjunction()
        while (isCurrentTokenExcludingNL(TokenType.Operator, "||")) {
            repeatedNL()
            val t = eat(TokenType.Operator, "||")
            repeatedNL()
            requireOperand()
            val n2 = conjunction()
            n = BinaryOpNode(position = t.position, node1 = n, node2 = n2, operator = "||")
        }
        return n
    }

    /**
     * conjunction:
     *     equality {{NL} '&&' {NL} equality}
     */
    fun conjunction(): ASTNode {
        var n = equality()
        while (isCurrentTokenExcludingNL(TokenType.Operator, "&&")) {
            repeatedNL()
            val t = eat(TokenType.Operator, "&&")
            repeatedNL()
            requireOperand()
            val n2 = equality()
            n = BinaryOpNode(position = t.position, node1 = n, node2 = n2, operator = "&&")
        }
        return n
    }

    /**
     * equality:
     *     comparison {equalityOperator {NL} comparison}
     */
    fun equality(): ASTNode {
        var n = comparison()
        while (currentToken.type == TokenType.Operator && currentToken.value in setOf("!=", "!==", "==", "===")) {
            val t = eat(TokenType.Operator)
            repeatedNL()
            requireOperand()
            val n2 = comparison()
            n = BinaryOpNode(position = t.position, node1 = n, node2 = n2, operator = t.value as String)
        }
        return n
    }

    /**
     * comparison:
     *     genericCallLikeComparison {comparisonOperator {NL} genericCallLikeComparison}
     *
     */
    fun comparison(): ASTNode {
        var n = infixOperation()
        while (currentToken.type == TokenType.Operator && currentToken.value in setOf("<", ">", "<=", ">=")) {
            val t = eat(TokenType.Operator)
            repeatedNL()
            requireOperand()
            val n2 = infixOperation()
            n = BinaryOpNode(position = t.position, node1 = n, node2 = n2, operator = t.value as String)
        }
        return n
    }

    /**
     * infixOperation:
     *     elvisExpression {(inOperator {NL} elvisExpression) | (isOperator {NL} type)}
     *
     * isOperator:
     *     'is'
     *     | NOT_IS
     *
     * NOT_IS:
     *     '!is' (Hidden | NL)
     *
     */
    fun infixOperation(): ASTNode {
        var n = elvisExpression()
        while (
            (currentToken.type == TokenType.Identifier && currentToken.value in setOf("is"))
            || (currentToken.`is`(TokenType.Operator, "!") && peekNextToken().`is`(TokenType.Identifier, "is"))
            || (currentToken.type == TokenType.Identifier && currentToken.value in setOf("in"))
            || (currentToken.`is`(TokenType.Operator, "!") && peekNextToken().`is`(TokenType.Identifier, "in"))
        ) {
            val token = currentToken
            val operatorName = if (currentToken.type == TokenType.Identifier) {
                eat(TokenType.Identifier).value as String
            } else {
                eat(TokenType.Operator, "!")
                "!${eat(TokenType.Identifier).value}"
            }
            repeatedNL()
            val n2 = if (operatorName.contains("is")) {
                type(isParseDottedIdentifiers = true, isIncludeLastIdentifierAsTypeName = true)
            } else {
                elvisExpression()
            }
            n = InfixFunctionCallNode(position = token.position, node1 = n, node2 = n2, functionName = operatorName)
        }
        return n
    }

    /**
     * elvisExpression:
     *     infixFunctionCall {{NL} elvis {NL} infixFunctionCall}
     *
     * elvis:
     *     QUEST_NO_WS ':'
     */
    fun elvisExpression(): ASTNode {
        var n = infixFunctionCall()
        while (isCurrentTokenExcludingNL(TokenType.Operator, "?:")) {
            repeatedNL()
            val t = eat(TokenType.Operator, "?:")
            repeatedNL()
            requireOperand()
            val n2 = infixFunctionCall()
            n = ElvisOpNode(position = t.position, primaryNode = n, fallbackNode = n2)
        }
        return n
    }

    /**
     * infixFunctionCall:
     *     rangeExpression {simpleIdentifier {NL} rangeExpression}
     */
    fun infixFunctionCall(): ASTNode {
        var n = rangeExpression()
        while (currentToken.type == TokenType.Identifier && currentToken.value !in setOf("else", "is", "!is", "in", "!in", "val", "var", "fun", "class", "for", "while", "do")) {
            val t = eat(TokenType.Identifier)
            repeatedNL()
            val n2 = rangeExpression()
            n = InfixFunctionCallNode(position = t.position, node1 = n, node2 = n2, functionName = t.value as String)
        }
        return n
    }

    /**
     * rangeExpression:
     *     additiveExpression {('..' | '..<') {NL} additiveExpression}
     *
     */
    fun rangeExpression(): ASTNode {
        var n = additiveExpression()
        while (currentToken.type == TokenType.Operator && currentToken.value in setOf("..", "..<")) {
            val t = eat(TokenType.Operator)
            repeatedNL()
            requireOperand()
            val n2 = additiveExpression()
            n = BinaryOpNode(position = t.position, node1 = n, node2 = n2, operator = t.value as String)
        }
        return n
    }

    /**
     *
     * additiveExpression:
     *     multiplicativeExpression {additiveOperator {NL} multiplicativeExpression}
     *
     */
    fun additiveExpression(): ASTNode {
        var node = multiplicativeExpression() // TODO fix order
        while (currentToken.type == TokenType.Operator && currentToken.value in setOf("+", "-")) {
            val t = currentToken
            eat(TokenType.Operator)
            repeatedNL()
            requireOperand()
            node = BinaryOpNode(t.position, node, multiplicativeExpression(), t.value.toString())
        }
        return node
    }

    /**
     *
     *
     * multiplicativeExpression:
     *     asExpression {multiplicativeOperator {NL} asExpression}
     *
     *
     */
    fun multiplicativeExpression(): ASTNode {
        var node = asExpression() // TODO fix order
        while (currentToken.type == TokenType.Operator && currentToken.value in setOf("*", "/", "%")) {
            val t = currentToken
            eat(TokenType.Operator)
            repeatedNL()
            requireOperand()
            node = BinaryOpNode(t.position, node, asExpression(), t.value.toString())
        }
        return node
    }

    /**
     *
     *
     * asExpression:
     *     prefixUnaryExpression {{NL} asOperator {NL} type}
     *
     *
     */
    fun asExpression(): ASTNode {
        fun isCurrentTokenExcludingNLAnAsOperator(): Boolean {
            val token = currentTokenExcludingNL()
            return token.`is`(TokenType.Identifier, "as") || token.`is`(TokenType.Identifier, "as?")
        }

        var node = prefixUnaryExpression()
        while (isCurrentTokenExcludingNLAnAsOperator()) {
            repeatedNL()
            val t = currentToken
            val isNullable = if (isCurrentToken(TokenType.Identifier, "as?")) {
                eat(TokenType.Identifier, "as?")
                true
            } else {
                eat(TokenType.Identifier, "as")
                false
            }
            repeatedNL()
            val type = type()
            node = AsOpNode(position = t.position, isNullable = isNullable, expression = node, type = type)
        }
        return node
    }

    /**
     * expression:
     *     disjunction
     */
    fun expression(): ASTNode {
        return disjunction()
    }

    /**
     * jumpExpression:
     *     ('throw' {NL} expression)
     *     | (('return' | RETURN_AT) [expression])
     *     | 'continue'
     *     | CONTINUE_AT
     *     | 'break'
     *     | BREAK_AT
     */
    fun jumpExpression(): ASTNode {
        val t = eat(TokenType.Identifier)
        when (t.value) {
            "throw" -> {
                repeatedNL()
                val expr = expression()
                return ThrowNode(position = t.position, value = expr)
            }
            "return" -> {
                var label = if (currentToken.`is`(TokenType.Symbol, "@")
                    && peekNextToken().type == TokenType.Identifier
                    && areTokensConsecutive(t, currentToken, peekNextToken())
                ) {
                    eat(TokenType.Symbol, "@")
                    eat(TokenType.Identifier).value as String
                } else ""
                val expr = if (!isSemi() && !isCurrentToken(TokenType.Symbol, "}")) {
                    expression()
                } else null
                return ReturnNode(position = t.position, value = expr, returnToLabel = label, returnToAddress = "")
            }
            "break", "continue" -> {
                // `break@outer` / `continue@outer` (RT-85)
                val label = if (currentToken.`is`(TokenType.Symbol, "@")
                    && peekNextToken().type == TokenType.Identifier
                    && areTokensConsecutive(t, currentToken, peekNextToken())
                ) {
                    eat(TokenType.Symbol, "@")
                    eat(TokenType.Identifier).value as String
                } else ""
                return if (t.value == "break") BreakNode(t.position, label, "") else ContinueNode(t.position, label, "")
            }
        }
        TODO(t.value.toString())
    }

    /**
     * block:
     *     '{'
     *     {NL}
     *     statements
     *     {NL}
     *     '}'
     */
    fun block(type: ScopeType): BlockNode {
        val position = currentToken.position
        eat(TokenType.Symbol, "{")
        repeatedNL()
        val statements = statements()
        repeatedNL()
        val closingBrace = eat(TokenType.Symbol, "}")
        return BlockNode(statements, position, type, FunctionBodyFormat.Block).also { it.endPosition = closingBrace.position }
    }

    /**
     * controlStructureBody
     * (used by forStatement, whileStatement, doWhileStatement, ifExpression, whenEntry)
     *   : block
     *   | statement
     *   ;
     */
    fun controlStructureBody(type: ScopeType): BlockNode {
        return if (isCurrentToken(TokenType.Symbol, "{")) {
            block(type)
        } else {
            val position = currentToken.position
            BlockNode(statement().flattened(), position, type, FunctionBodyFormat.Statement)
        }
    }

    /**
     * typeArguments:
     *     '<'
     *     {NL}
     *     typeProjection
     *     {{NL} ',' {NL} typeProjection}
     *     [{NL} ',']
     *     {NL}
     *     '>'
     *
     * typeProjection:
     *     ([typeProjectionModifiers] type)
     *     | '*'
     */
    fun typeArguments(): List<TypeNode> {
        val arguments = mutableListOf<TypeNode>()
        eat(TokenType.Operator, "<")
        repeatedNL()
        arguments += type()
        repeatedNL()
        while (!isCurrentToken(TokenType.Operator, ">")) {
            eat(TokenType.Symbol, ",")
            repeatedNL()
            arguments += type()
            repeatedNL()
        }
        if (isCurrentToken(TokenType.Symbol, ",")) {
            eat(TokenType.Symbol, ",")
            repeatedNL()
        }
        eat(TokenType.Operator, ">")
        return arguments
    }

    /**
     * typeParameter:
     *     [typeParameterModifiers] {NL} simpleIdentifier [{NL} ':' {NL} type]
     *
     */
    fun typeParameter(): TypeParameterNode {
        repeatedNL()
        val t = currentToken
        val isReified = currentToken.type == TokenType.Identifier && currentToken.value == "reified"
        if (isReified) {
            eat(TokenType.Identifier, "reified")
            repeatedNL()
        }
        val name = userDefinedIdentifier()
        val typeUpperBound = if (isCurrentTokenExcludingNL(TokenType.Symbol, ":")) {
            repeatedNL()
            eat(TokenType.Symbol, ":")
            repeatedNL()
            type()
        } else null
        return TypeParameterNode(position = t.position, name = name, typeUpperBound = typeUpperBound, isReified = isReified)
    }

    /**
     * typeParameters:
     *     '<'
     *     {NL}
     *     typeParameter
     *     {{NL} ',' {NL} typeParameter}
     *     [{NL} ',']
     *     {NL}
     *     '>'
     *
     */
    fun typeParameters(): List<TypeParameterNode> {
        val parameters = mutableListOf<TypeParameterNode>()
        eat(TokenType.Operator, "<")
        repeatedNL()
        parameters += typeParameter()
        repeatedNL()
        while (!isCurrentToken(TokenType.Operator, ">")) {
            eat(TokenType.Symbol, ",")
            repeatedNL()
            parameters += typeParameter()
            repeatedNL()
        }
        if (isCurrentToken(TokenType.Symbol, ",")) {
            eat(TokenType.Symbol, ",")
            repeatedNL()
        }
        eat(TokenType.Operator, ">")
        return parameters
    }

    /**
     * nullableType:
     *     (typeReference | parenthesizedType) {NL} (quest {quest})
     *
     * quest:
     *     QUEST_NO_WS
     *     | QUEST_WS
     *
     * typeReference:
     *     userType
     *     | 'dynamic'
     *
     * userType:
     *     simpleUserType {{NL} '.' {NL} simpleUserType}
     *
     * simpleUserType:
     *     simpleIdentifier [{NL} typeArguments]
     *
     */
    fun typeReference(isParseDottedIdentifiers: Boolean = false, isIncludeLastIdentifierAsTypeName: Boolean = false): TypeNode {
        if (isCurrentToken(TokenType.Operator, "*")) {
            val t = eat(TokenType.Operator, "*")
            return TypeNode(t.position, "*", null, false)
        }

        var cursorPosBeforeLastDot: Int? = null
        val nameB = StringBuilder()
        val t = eat(TokenType.Identifier)
        nameB.append(t.value as String)
        // A nested class `Liste.Knoten` (RT-91) or the type of a companion object (RT-67), e.g.
        // of a Codepad result `Karte`. Like class names, their names start with a capital letter.
        while (!isParseDottedIdentifiers && isCurrentToken(TokenType.Operator, ".") && peekNextToken().let { it.type == TokenType.Identifier && (it.value as String).first().isUpperCase() }) {
            eat(TokenType.Operator, ".")
            nameB.append(".").append(eat(TokenType.Identifier).value as String)
        }
        while (isParseDottedIdentifiers && isCurrentTokenExcludingNL(TokenType.Operator, ".")) {
            cursorPosBeforeLastDot = tokenIndex
            repeatedNL()
            eat(TokenType.Operator, ".")
            nameB.append(".")
            repeatedNL()
            if (currentToken.type == TokenType.Identifier) {
                nameB.append(eat(TokenType.Identifier).value as String)
            } else {
                resetTokenToIndex(cursorPosBeforeLastDot)
                break
            }
        }
        val name = if (isParseDottedIdentifiers) nameB.toString() else nestedClassName(nameB.toString())
        if (!isParseDottedIdentifiers && '.' in name) nestedClasses?.get(name)?.let { checkNestedClassAccess(name, it, t.position) }
        val argument = if (isCurrentTokenExcludingNL(TokenType.Operator, "<")) {
            typeArguments()
        } else null
        val isNullable = if (isCurrentTokenExcludingNL(TokenType.Symbol, "?")) {
            repeatedNL()
            eat(TokenType.Symbol, "?")
            true
        } else false
        if (!isIncludeLastIdentifierAsTypeName && argument == null && !isNullable && cursorPosBeforeLastDot != null) {
            resetTokenToIndex(cursorPosBeforeLastDot)
            return TypeNode(t.position, name.substringBeforeLast("."), argument, isNullable)
        }
        return TypeNode(t.position, name, argument, isNullable)
    }

    /**
     * functionType:
     *     [receiverType {NL} '.' {NL}]
     *     functionTypeParameters
     *     {NL}
     *     '->'
     *     {NL}
     *     type
     *
     * functionTypeParameters:
     *     '('
     *     {NL}
     *     [parameter | type]
     *     {{NL} ',' {NL} (parameter | type)}
     *     [{NL} ',']
     *     {NL}
     *     ')'
     *
     */
    fun functionType(): FunctionTypeNode {
        val typeParameters = mutableListOf<TypeNode>()
        val receiverType = if (!currentToken.`is`(TokenType.Operator, "(")) {
            receiverTypeOrIdentifier().first
        } else null
        val t = eat(TokenType.Operator, "(")
        repeatedNL()
        var hasEatenComma = false
        while (!isCurrentTokenExcludingNL(TokenType.Operator, ")")) {
            if (typeParameters.isNotEmpty() && !hasEatenComma) {
                throw ExpectTokenMismatchException(",", currentToken.position)
            }

            val originalTokenIndex = tokenIndex
            try {
                eat(TokenType.Identifier)
                repeatedNL()
                eat(TokenType.Symbol, ":")
                repeatedNL()
            } catch (_: ParseException) {
                resetTokenToIndex(originalTokenIndex)
            }

            typeParameters += type()
            repeatedNL()
            if (isCurrentToken(TokenType.Symbol, ",")) {
                eat(TokenType.Symbol, ",")
                repeatedNL()
                hasEatenComma = true
            }
        }
        eat(TokenType.Operator, ")")

        repeatedNL()
        eat(TokenType.Symbol, "->")
        repeatedNL()
        val returnType = type()

        return FunctionTypeNode(
            position = t.position,
            receiverType = receiverType,
            parameterTypes = typeParameters,
            returnType = returnType,
            isNullable = false,
        )
    }

    /**
     * parenthesizedType:
     *     '('
     *     {NL}
     *     type
     *     {NL}
     *     ')'
     *
     * nullableType:
     *     (typeReference | parenthesizedType) {NL} (quest {quest})
     *
     */
    fun nullableParenthesizedType(): TypeNode {
        eat(TokenType.Operator, "(")
        repeatedNL()
        val type = type(isTryParenthesizedType = false)
        repeatedNL()
        eat(TokenType.Operator, ")")
        val isNullable = if (isCurrentTokenExcludingNL(TokenType.Symbol, "?")) {
            repeatedNL()
            eat(TokenType.Symbol, "?")
            true
        } else false
        return type.copy(isNullable)
    }

    /**
     * type:
     *     [typeModifiers] (functionType | parenthesizedType | nullableType | typeReference | definitelyNonNullableType)
     *
     */
    fun type(isTryParenthesizedType: Boolean = true, isParseDottedIdentifiers: Boolean = false, isIncludeLastIdentifierAsTypeName: Boolean = false): TypeNode {
        val originalTokenIndex = tokenIndex
        val lastException: Throwable?
        try {
            return functionType()
        } catch (e: ParseException) {
            resetTokenToIndex(originalTokenIndex)
            lastException = e
        }
        return when {
            isCurrentToken(TokenType.Operator, "(") ->
                if (isTryParenthesizedType) {
                    nullableParenthesizedType()
                } else {
                    throw lastException!!
                }
            else -> typeReference(isParseDottedIdentifiers = isParseDottedIdentifiers, isIncludeLastIdentifierAsTypeName = isIncludeLastIdentifierAsTypeName)
        }
    }

    /**
     * variableDeclaration:
     *     {annotation} {NL} simpleIdentifier [{NL} ':' {NL} type]
     *
     */
    fun variableDeclaration(): Pair<String, TypeNode?> {
        val name = userDefinedIdentifier()
        val type = if (isCurrentTokenExcludingNL(TokenType.Symbol, ":")) {
            repeatedNL()
            eat(TokenType.Symbol, ":")
            repeatedNL()
            type()
        } else null
        return name to type
    }

    private fun inferredAccessorType(initialValue: ASTNode?): TypeNode = when (initialValue) {
        is IntegerNode -> TypeNode(initialValue.position, "Int", null, false)
        is DoubleNode -> TypeNode(initialValue.position, "Double", null, false)
        is LongNode -> TypeNode(initialValue.position, "Long", null, false)
        is BooleanNode -> TypeNode(initialValue.position, "Boolean", null, false)
        is StringLiteralNode -> TypeNode(initialValue.position, "String", null, false)
        else -> throw RuntimeException("Type is needed if a custom accessor has no inferable initial value")
    }

    // `internal` means visible in the module, which a BlueK project is as a whole (RT-80).
    fun Set<String>.toPropertyModifiers() = this.filter { it !in DEFAULT_VISIBILITY }.map {
        when (it) {
            "open" -> PropertyModifier.open
            "override" -> PropertyModifier.override
            "private" -> PropertyModifier.private
            "const" -> PropertyModifier.const
            "abstract" -> PropertyModifier.abstract
            "protected" -> PropertyModifier.protected
            "lateinit" -> PropertyModifier.lateinit
            else -> throw ParseException("Modifier `$it` cannot be applied to properties")
        }
    }.toSet()

    /**
     * propertyDeclaration:
     *     [modifiers]
     *     ('val' | 'var')
     *     [{NL} typeParameters]
     *     [{NL} receiverType {NL} '.']
     *     ({NL} (multiVariableDeclaration | variableDeclaration))
     *     [{NL} typeConstraints]
     *     [{NL} (('=' {NL} expression) | propertyDelegate)]
     *     [{NL} ';']
     *     {NL}
     *     (([getter] [{NL} [semi] setter]) | ([setter] [{NL} [semi] getter]))
     *
     *
     */
    fun propertyDeclaration(modifiers: Set<String>, isProcessBody: Boolean = true): PropertyDeclarationNode {
        if (modifiers.any { it.startsWith("@") }) throw SemanticException(currentToken.position, "Test annotations cannot annotate properties")
        val explicitPublic = "public" in modifiers
        val modifiers = modifiers.toPropertyModifiers()
        val t = currentToken
        val isMutable = eat(TokenType.Identifier).let {
            when (it.value) {
                "val" -> false
                "var" -> true
                else -> throw UnexpectedTokenException(it)
            }
        }
        repeatedNL()
        // Local destructuring is handled by statement(); here, e.g. in a class body, Kotlin rejects it.
        if (currentToken.type == TokenType.Operator && currentToken.value == "(") {
            throw SemanticException(t.position, "Destructuring declarations are only allowed for local variables/values")
        }
        val typeParameters = if (currentToken.type == TokenType.Operator && currentToken.value == "<") {
            typeParameters()
        } else emptyList()
        val (receiver, name) = receiverTypeAndIdentifier()
        val type = if (isCurrentTokenExcludingNL(TokenType.Symbol, ":")) {
            repeatedNL()
            eat(TokenType.Symbol, ":")
            repeatedNL()
            type()
        } else null

        var initialValueSourceRange: IntRange? = null
        val initialValue = if (currentToken.type == TokenType.Symbol && currentToken.value == "=") {
            eat(TokenType.Symbol, "=")
            // `val symbol =` with the value on the next line, as formatters write long values (RT-70)
            repeatedNL()
            requireOperand()
            val start = currentToken.position.index
            expression().also { initialValueSourceRange = start until currentToken.position.index }
        } else {
            null
        }
//        repeatedNL() // this would cause the NL before the next statement not recognized

        fun nextNonNLSemiToken(): Token {
            val originalTokenIndex = tokenIndex
            var token = currentTokenExcludingNL(isResetIndex = false)
            if (token.type == TokenType.Semicolon) {
                token = readToken()
            }
            resetTokenToIndex(originalTokenIndex)
            return token
        }

        var nextToken = currentTokenExcludingNL()
        // `private` only belongs to this property when an accessor follows; otherwise it is the
        // modifier of the next class member and must not be consumed here.
        val setterIsPrivate = nextToken.type == TokenType.Identifier && nextToken.value == "private" && run {
            val originalTokenIndex = tokenIndex
            repeatedNL()
            eat(TokenType.Identifier, "private")
            repeatedNL()
            val afterPrivate = currentToken
            val isAccessor = afterPrivate.type == TokenType.Identifier && afterPrivate.value in setOf("get", "set")
            resetTokenToIndex(originalTokenIndex)
            isAccessor
        }
        if (setterIsPrivate) {
            repeatedNL()
            eat(TokenType.Identifier, "private")
            repeatedNL()
            nextToken = currentTokenExcludingNL()
        }
        val accessors = when (nextToken.value.takeIf { nextToken.type == TokenType.Identifier }) {
            "get" -> {
                repeatedNL()
                val accessorType = type ?: inferredAccessorType(initialValue)
                val getter = getter(accessorType, isProcessBody)
                val next = nextNonNLSemiToken()
                val privateSetter = next.type == TokenType.Identifier && next.value == "private"
                if (privateSetter) {
                    repeatedNL()
                    eat(TokenType.Identifier, "private")
                    repeatedNL()
                }
                val setter = if (privateSetter || next.type == TokenType.Identifier && next.value == "set") {
                    repeatedNL()
                    if (isSemi()) semi()
                    setter(accessorType, isProcessBody)
                } else null
                PropertyAccessorsNode(nextToken.position, accessorType, getter, setter, privateSetter)
            }
            "set" -> {
                repeatedNL()
                val accessorType = type ?: inferredAccessorType(initialValue)
                val setter = setter(accessorType, isProcessBody)
                val next = nextNonNLSemiToken()
                val getter = if (next.type == TokenType.Identifier && next.value == "get") {
                    repeatedNL()
                    if (isSemi()) semi()
                    getter(accessorType, isProcessBody)
                } else null
                PropertyAccessorsNode(nextToken.position, accessorType, getter, setter, setterIsPrivate, setterIsPrivate && setter.body?.statements?.isEmpty() == true)
            }
            else -> null
        }
        return PropertyDeclarationNode(position = t.position, name = name, declaredModifiers = modifiers, typeParameters = typeParameters, receiver = receiver, declaredType = type, isMutable = isMutable, initialValue = initialValue, accessors = accessors).also {
            it.explicitPublic = explicitPublic
            it.sourceEnd = currentToken.position.index
            it.initialValueSourceRange = initialValueSourceRange
        }
    }

    /**
     * getter:
     *     [modifiers] 'get' [{NL} '(' {NL} ')' [{NL} ':' {NL} type] {NL} functionBody]
     *
     */
    fun getter(type: TypeNode, isProcessBody: Boolean = true): FunctionDeclarationNode {
        val t = eat(TokenType.Identifier, "get")
        repeatedNL()
        eat(TokenType.Operator, "(")
        repeatedNL()
        eat(TokenType.Operator, ")")
        repeatedNL()
        val body = if (isProcessBody) functionBody() else dummyBlockNode()
        return FunctionDeclarationNode(position = t.position, name = "get", declaredReturnType = type, valueParameters = emptyList(), body = body)
    }

    /**
     * setter:
     *     [modifiers] 'set' [{NL} '(' {NL} functionValueParameterWithOptionalType [{NL} ','] {NL} ')' [{NL} ':' {NL} type] {NL} functionBody]
     *
     * functionValueParameterWithOptionalType:
     *     [parameterModifiers] parameterWithOptionalType [{NL} '=' {NL} expression]
     *
     * parameterWithOptionalType:
     *     simpleIdentifier {NL} [':' {NL} type]
     *
     */
    fun setter(type: TypeNode, isProcessBody: Boolean = true): FunctionDeclarationNode {
        val t = eat(TokenType.Identifier, "set")
        repeatedNL()
        val hasParameterList = isCurrentTokenExcludingNL(TokenType.Operator, "(")
        val parameterName = if (hasParameterList) {
            eat(TokenType.Operator, "(")
            repeatedNL()
            userDefinedIdentifier().also {
                repeatedNL()
                eat(TokenType.Operator, ")")
                repeatedNL()
            }
        } else "value"
        val returnType = if (false /* Kotlin only permits Unit as return type. No point to support this syntax */
                && isCurrentToken(TokenType.Symbol, ":")) {
            eat(TokenType.Symbol, ":")
            repeatedNL()
            type().also { repeatedNL() }
        } else {
            TypeNode(t.position, "Unit", null, false)
        }
        val body = if (isProcessBody && hasParameterList) functionBody() else dummyBlockNode()
        return FunctionDeclarationNode(
            position = t.position,
            name = "set",
            declaredReturnType = returnType,
            valueParameters = listOf(
                FunctionValueParameterNode(t.position, parameterName, type, null, emptySet())
            ),
            body = body
        )
    }

    /**
     * functionValueParameters:
     *     '('
     *     {NL}
     *     [functionValueParameter {{NL} ',' {NL} functionValueParameter} [{NL} ',']]
     *     {NL}
     *     ')'
     *
     *
     */
    fun functionValueParameters(): List<FunctionValueParameterNode> {
        val parameters = mutableListOf<FunctionValueParameterNode>()
        var isLastTokenComma = false
        eat(TokenType.Operator, "(")
        repeatedNL()
        while (currentToken.type == TokenType.Identifier) {
            if (parameters.isNotEmpty()) {
                if (!isLastTokenComma) {
                    throw UnexpectedTokenException(currentToken)
                }
            }
            parameters += functionValueParameter()
            isLastTokenComma = false
            repeatedNL()
            if (currentToken.type == TokenType.Symbol && currentToken.value == ",") {
                eat(TokenType.Symbol, ",")
                repeatedNL()
                isLastTokenComma = true
            }
        }
        eat(TokenType.Operator, ")")
        return parameters
    }

    /**
     * parameter:
     *     simpleIdentifier
     *     {NL}
     *     ':'
     *     {NL}
     *     type
     *
     */
    fun parameter(): Pair<String, TypeNode> {
        val name = userDefinedIdentifier()
        repeatedNL()
        eat(TokenType.Symbol, ":")
        repeatedNL()
        val type = type()
        return name to type
    }

    fun Set<String>.toFunctionValueParameterModifiers() = this.map {
        when (it) {
            "vararg" -> FunctionValueParameterModifier.vararg
            "noinline" -> FunctionValueParameterModifier.noinline
            "crossinline" -> FunctionValueParameterModifier.crossinline
            else -> throw ParseException("Modifier `$it` cannot be applied to function value parameters")
        }
    }.toSet()

    /**
     * functionValueParameter:
     *     [parameterModifiers] parameter [{NL} '=' {NL} expression]
     *
     * parameterModifiers:
     *     annotation | parameterModifier {annotation | parameterModifier}
     *
     * parameterModifier:
     *     'vararg'
     *     | 'noinline'
     *     | 'crossinline'
     *
     */
    fun functionValueParameter(): FunctionValueParameterNode {
        val t = currentToken
        val modifiers = modifiers().toFunctionValueParameterModifiers()
        val (name, type) = parameter()
        repeatedNL()
        var defaultValueSource: String? = null
        val defaultValue = if (currentToken.type == TokenType.Symbol && currentToken.value == "=") {
            eat(TokenType.Symbol, "=")
            repeatedNL()
            requireOperand()
            val start = currentToken.position.index
            expression().also {
                defaultValueSource = lexer.code.substring(start, lastToken().endExclusive.index).trimEnd()
            }
        } else null
        return FunctionValueParameterNode(position = t.position, name = name, declaredType = type, defaultValue = defaultValue, modifiers = modifiers).also {
            it.defaultValueSource = defaultValueSource
        }
    }

    /**
     * functionBody:
     *     block
     *     | ('=' {NL} expression)
     */
    fun functionBody(): BlockNode {
        val position = currentToken.position
        if (currentToken.type == TokenType.Symbol && currentToken.value == "=") {
            eat(TokenType.Symbol, "=")
            repeatedNL()
            requireOperand()
            return BlockNode(listOf(expression()), position, ScopeType.Function, FunctionBodyFormat.Expression)
        } else {
            return block(ScopeType.Function)
        }
    }

    /**
     * receiverType:
     *     [typeModifiers] (parenthesizedType | nullableType | typeReference)
     *
     * nullableType:
     *     (typeReference | parenthesizedType) {NL} (quest {quest})
     *
     * typeReference:
     *     userType
     *     | 'dynamic'
     */
    fun receiverTypeOrIdentifier(): Pair<TypeNode?, String?> {
        // TODO revisit when package is supported
//        val identifiers = mutableListOf<String>()
//        var hasEatenQuestionMark = false
//        var numOfDotsAfterQuestionMark = 0
//        do {
//            if (hasEatenQuestionMark) {
//                ++numOfDotsAfterQuestionMark
//                if (numOfDotsAfterQuestionMark > 1) {
//                    throw ExpectTokenMismatchException("(", currentToken.position)
//                }
//            }
//            if (identifiers.isNotEmpty()) {
//                if (isCurrentToken(TokenType.Operator, "?.")) {
//                    eat(TokenType.Operator, "?.")
//                } else {
//                    eat(TokenType.Operator, ".")
//                }
//            }
//            var identifier = userDefinedIdentifier()
//            repeatedNL()
//            if (isCurrentToken(TokenType.Operator, "?.")) {
//                identifier += "?"
//                hasEatenQuestionMark = true
//            }
//            identifiers += identifier
//        } while (isCurrentToken(TokenType.Operator, ".") || isCurrentToken(TokenType.Operator, "?."))
//        val name = identifiers.removeLast()
//        val receiver = identifiers.takeIf { it.isNotEmpty() }?.joinToString(".")
//        return receiver to name

        val type = if (isCurrentToken(TokenType.Operator, "(")) {
            nullableParenthesizedType()
        } else {
            typeReference(isParseDottedIdentifiers = true)
        }
        val isNullable = if (isCurrentToken(TokenType.Operator, "?.")) {
            eat(TokenType.Operator, "?.")
            true
        } else if (isCurrentToken(TokenType.Operator, ".")) {
            eat(TokenType.Operator, ".")
            false
        } else { // no receiver
            if (!type.arguments.isNullOrEmpty()) {
                throw ParseException("Unexpected token '<'")
            }
            if (type.isNullable) {
                throw ParseException("Unexpected token '?'")
            }
            return null to type.name
        }
        return type.copy(isNullable = isNullable) to null
    }

    fun receiverTypeAndIdentifier(): Pair<TypeNode?, String> {
        val (receiverType, identifier) = receiverTypeOrIdentifier()
        if (receiverType == null) {
            return null to identifier!!
        }
        val name = userDefinedIdentifier()
        return receiverType to name
    }

    fun Set<String>.toFunctionModifiers() = this.filter { it !in DEFAULT_VISIBILITY && !it.startsWith("@") }.map {
        when (it) {
            "operator" -> FunctionModifier.operator
            "open" -> FunctionModifier.open
            "override" -> FunctionModifier.override
            "abstract" -> FunctionModifier.abstract
            "infix" -> FunctionModifier.infix
            "nullaware" -> FunctionModifier.nullaware
            "inline" -> FunctionModifier.inline
            "private" -> FunctionModifier.private
            "protected" -> FunctionModifier.protected
            else -> throw ParseException("Modifier `$it` cannot be applied to function")
        }
    }.toSet()

    /**
     *
     * functionDeclaration:
     *     [modifiers]
     *     'fun'
     *     [{NL} typeParameters]
     *     [{NL} receiverType {NL} '.']
     *     {NL}
     *     simpleIdentifier
     *     {NL}
     *     functionValueParameters
     *     [{NL} ':' {NL} type]
     *     [{NL} typeConstraints]
     *     [{NL} functionBody]
     *
     */
    fun functionDeclaration(modifiers: Set<String>, isProcessBody: Boolean = true, isBodyOptional: Boolean = false): FunctionDeclarationNode {
        val annotations = modifiers.filter { it.startsWith("@") }.map { it.removePrefix("@") }.toSet()
        val explicitPublic = "public" in modifiers
        val modifiers = modifiers.toFunctionModifiers()
        val t = eat(TokenType.Identifier, "fun")
        repeatedNL()
        val typeParameters = if (currentToken.type == TokenType.Operator && currentToken.value == "<") {
            typeParameters()
        } else emptyList()
        val (receiver, name) = receiverTypeAndIdentifier()
        val valueParameters = functionValueParameters()
        repeatedNL()
        val type = if (isCurrentToken(type = TokenType.Symbol, value = ":")) {
            eat(TokenType.Symbol, ":")
            repeatedNL()
            val type = type()
            repeatedNL()
            type
        } else {
            null
        }
        val hasBody = isCurrentToken(TokenType.Symbol, "=") || isCurrentTokenExcludingNL(TokenType.Symbol, "{")
        val body = if (!isProcessBody || FunctionModifier.abstract in modifiers || (isBodyOptional && !hasBody)) {
            null
        } else {
            functionBody()
        }
        return FunctionDeclarationNode(
            position = t.position,
            name = name,
            receiver = receiver,
            declaredReturnType = type ?: TypeNode(t.position, "Unit", null, false).takeIf { body == null || body.format == FunctionBodyFormat.Block },
            valueParameters = valueParameters,
            body = body,
            typeParameters = typeParameters,
            declaredModifiers = modifiers,
        ).also {
            it.annotations = annotations
            it.explicitPublic = explicitPublic
            it.sourceEnd = currentToken.position.index
        }
    }

    fun dummyBlockNode() = BlockNode(emptyList(), SourcePosition("", 1, 1), ScopeType.Function, FunctionBodyFormat.Block)

    fun Set<String>.toClassParameterModifiers(): List<Any> = this.filter { it !in DEFAULT_VISIBILITY }.map {
        when (it) {
            "vararg" -> /*FunctionValueParameterModifier.vararg*/ throw UnsupportedOperationException("vararg in class primary constructor is not supported")
            "open" -> PropertyModifier.open
            "override" -> PropertyModifier.override
            "private" -> PropertyModifier.private
            "protected" -> PropertyModifier.protected
            else -> throw ParseException("Modifier `$it` cannot be applied to class parameter")
        }
    }

    /**
     * classParameter:
     *     [modifiers]
     *     ['val' | 'var']
     *     {NL}
     *     simpleIdentifier
     *     ':'
     *     {NL}
     *     type
     *     [{NL} '=' {NL} expression]
     */
    fun classParameter(): ClassParameterNode {
        val t = currentToken
        val declared = modifiers()
        val modifiers = declared.toClassParameterModifiers()
        val isMutable = if (currentToken.type == TokenType.Identifier && currentToken.value in setOf("val", "var")) {
            (currentToken.value == "var").also { eat(TokenType.Identifier) }
        } else null
        repeatedNL()
        val name = userDefinedIdentifier()
        eat(TokenType.Symbol, ":")
        repeatedNL()
        val type = type()
        var defaultValueSource: String? = null
        val defaultValue = if (isCurrentTokenExcludingNL(TokenType.Symbol, "=")) {
            repeatedNL()
            eat(TokenType.Symbol, "=")
            repeatedNL()
            val start = currentToken.position.index
            expression().also {
                defaultValueSource = lexer.code.substring(start, lastToken().endExclusive.index).trimEnd()
            }
        } else null
        return ClassParameterNode(
            position = t.position,
            isProperty = isMutable != null,
            isMutable = isMutable == true,
            modifiers = modifiers.filterIsInstance<PropertyModifier>().toSet(),
            parameter = FunctionValueParameterNode(
                position = t.position,
                name = name,
                declaredType = type,
                defaultValue = defaultValue,
                modifiers = modifiers.filterIsInstance<FunctionValueParameterModifier>().toSet(),
            ).also { it.defaultValueSource = defaultValueSource }
        ).also { it.explicitPublic = "public" in declared }
    }

    /**
     * primaryConstructor:
     *     [[modifiers] 'constructor' {NL}] classParameters
     *
     * classParameters:
     *     '('
     *     {NL}
     *     [classParameter {{NL} ',' {NL} classParameter} [{NL} ',']]
     *     {NL}
     *     ')'
     */
    fun primaryConstructor() : ClassPrimaryConstructorNode {
        val t = currentToken
        val parameters = mutableListOf<ClassParameterNode>()
        if (isCurrentToken(TokenType.Identifier, "constructor")) {
            eat(TokenType.Identifier, "constructor")
            repeatedNL()
        }
        eat(TokenType.Operator, "(")
        repeatedNL()
        var hasEatenComma = false
        while (!isCurrentTokenExcludingNL(TokenType.Operator, ")")) {
            if (parameters.isNotEmpty()) {
                if (!hasEatenComma) {
                    throw ExpectTokenMismatchException(",", currentToken.position)
                }
            }
            parameters += classParameter()
            repeatedNL()
            hasEatenComma = false
            if (isCurrentToken(TokenType.Symbol, ",")) {
                eat(TokenType.Symbol, ",")
                repeatedNL()
                hasEatenComma = true
            }
        }
        repeatedNL()
        eat(TokenType.Operator, ")")
        return ClassPrimaryConstructorNode(position = t.position, parameters = parameters)
    }

    /**
     * classMemberDeclarations:
     *     {classMemberDeclaration [semis]}
     *
     * classMemberDeclaration:
     *     declaration
     *     | companionObject
     *     | anonymousInitializer
     *     | secondaryConstructor
     *
     * anonymousInitializer:
     *     'init' {NL} block
     */
    fun classMemberDeclarations(isInterface: Boolean): List<ASTNode> {
        val declarations = mutableListOf<ASTNode>()
        while (!isCurrentTokenExcludingNL(TokenType.Symbol, "}")) {
            declarations += if (isCurrentToken(TokenType.Identifier, "constructor")) {
                val t = eat(TokenType.Identifier, "constructor")
                val parameters = functionValueParameters()
                // `: this(...)` delegates to another constructor of the class (RT-83).
                val delegationArguments = if (isCurrentTokenExcludingNL(TokenType.Symbol, ":")) {
                    repeatedNL()
                    eat(TokenType.Symbol, ":")
                    repeatedNL()
                    if (isCurrentToken(TokenType.Identifier, "super")) {
                        throw SemanticException(currentToken.position, "Delegation to a superclass constructor with `super(...)` is not supported. Give the class a primary constructor and delegate to it with `this(...)`.")
                    }
                    eat(TokenType.Identifier, "this")
                    valueArguments()
                } else null
                // The body is optional, as in `constructor() : this(0)`.
                val body = if (isCurrentTokenExcludingNL(TokenType.Symbol, "{")) {
                    repeatedNL()
                    block(ScopeType.Function)
                } else BlockNode(emptyList(), t.position, ScopeType.Function, FunctionBodyFormat.Block)
                ClassSecondaryConstructorNode(t.position, parameters, body, delegationArguments)
            } else if (isCurrentToken(TokenType.Identifier, "companion") && peekNextToken().let { it.type == TokenType.Identifier && it.value == "object" }) {
                val t = eat(TokenType.Identifier, "companion")
                objectDeclaration(emptySet(), companionPosition = t.position)
            } else if (isCurrentToken(TokenType.Identifier, "init")) {
                val t = eat(TokenType.Identifier, "init")
                repeatedNL()
                val block = block(ScopeType.Initializer)
                ClassInstanceInitializerNode(position = t.position, block = block).also { it.sourceEnd = currentToken.position.index }
            } else {
                declaration(isInterface = isInterface, isMember = true)
            }

            if (isSemi()) {
                semis()
            }
        }
        return declarations
    }

    /**
     * classBody:
     *     '{'
     *     {NL}
     *     classMemberDeclarations
     *     {NL}
     *     '}'
     */
    fun classBody(isInterface: Boolean): List<ASTNode> {
        eat(TokenType.Symbol, "{")
        repeatedNL()
        val declarations = classMemberDeclarations(isInterface = isInterface)
        repeatedNL()
        eat(TokenType.Symbol, "}")
        return declarations
    }

    /**
     * delegationSpecifiers:
     *     annotatedDelegationSpecifier {{NL} ',' {NL} annotatedDelegationSpecifier}
     *
     * annotatedDelegationSpecifier:
     *     {annotation} {NL} delegationSpecifier
     *
     * delegationSpecifier:
     *     constructorInvocation
     *     | explicitDelegation
     *     | userType
     *     | functionType
     *     | ('suspend' {NL} functionType)
     *
     */
    fun delegationSpecifiers(): List<ASTNode> {
        return buildList {
            add(constructorInvocationOrUserType())
            while (isCurrentTokenExcludingNL(TokenType.Symbol, ",")) {
                repeatedNL()
                eat(TokenType.Symbol, ",")
                repeatedNL()
                add(constructorInvocationOrUserType())
            }
        }
    }
    /**
     * constructorInvocation:
     *     userType {NL} valueArguments
     *
     */
    fun constructorInvocationOrUserType(): ASTNode {
        val type = typeReference()
        if (!isCurrentTokenExcludingNL(TokenType.Operator, "(")) {
            return type
        }
        repeatedNL()
        val arguments = valueArguments()
        return FunctionCallNode(
            function = type,
            arguments = arguments,
            declaredTypeArguments = type.arguments ?: emptyList(),
            position = currentToken.position,
            isSuperclassConstruction = true,
        )
    }

    /**
     * modifiers:
     *     annotation | modifier {annotation | modifier}
     *
     * modifier:
     *     (classModifier | memberModifier | visibilityModifier | functionModifier | propertyModifier | inheritanceModifier | parameterModifier | platformModifier) {NL}
     *
     */
    fun modifiers(): Set<String> {
        val modifiers = mutableSetOf<String>()
        while (true) {
            if (isCurrentToken(TokenType.Symbol, "@")) {
                val position = eat(TokenType.Symbol, "@").position
                val parts = mutableListOf(userDefinedIdentifier())
                while (isCurrentToken(TokenType.Operator, ".")) {
                    eat(TokenType.Operator, ".")
                    parts += userDefinedIdentifier()
                }
                val name = parts.joinToString(".")
                val qualified = if (parts.size == 1) annotationImports[name] ?: name else name
                val simple = qualified.substringAfterLast('.')
                if (simple !in setOf("Test", "BeforeTest", "AfterTest", "Ignore") || qualified != "kotlin.test.$simple") {
                    throw SemanticException(position, "Unsupported annotation @$name. Import kotlin.test.Test, BeforeTest, AfterTest or Ignore (or use their qualified names).")
                }
                if (!modifiers.add("@$simple")) throw SemanticException(position, "Duplicate annotation @$simple")
                if (isCurrentToken(TokenType.Operator, "(")) {
                    eat(TokenType.Operator, "(")
                    eat(TokenType.Operator, ")")
                }
                repeatedNL()
            } else if (currentToken.type == TokenType.Identifier && (currentToken.value in ACCEPTED_MODIFIERS || isDataClassModifier() || isInnerClassModifier())) {
                modifiers += currentToken.value as String
                eat(TokenType.Identifier)
                repeatedNL()
            } else break
        }
        return modifiers
    }

    /** `data` is a modifier only before `class`; elsewhere it stays a name (`val data = …`, RT-64). */
    private fun isDataClassModifier(): Boolean =
        currentToken.value == "data" && peekNextToken().let { it.type == TokenType.Identifier && it.value == "class" }

    /** Likewise `inner`, before `class` or another class modifier; elsewhere it stays a name (RT-92). */
    private fun isInnerClassModifier(): Boolean =
        currentToken.value == "inner" && peekNextToken().let { it.type == TokenType.Identifier && (it.value == "class" || it.value in ACCEPTED_MODIFIERS) }

    fun Set<String>.toClassModifiers() = this.filter { it !in DEFAULT_VISIBILITY && !it.startsWith("@") }.map {
        when (it) {
            "open" -> ClassModifier.open
            "enum" -> ClassModifier.enum
            "abstract" -> ClassModifier.abstract
            "data" -> ClassModifier.data
            "sealed" -> ClassModifier.sealed
            else -> throw ParseException("Modifier `$it` cannot be applied to class")
        }
    }.toSet()

    /**
     * enumEntry:
     *     [modifiers {NL}] simpleIdentifier [{NL} valueArguments] [{NL} classBody]
     *
     */
    fun enumEntry(): EnumEntryNode {
        val t = currentToken
        val name = userDefinedIdentifier()
        val valueArguments = if (isCurrentTokenExcludingNL(TokenType.Operator, "(")) {
            repeatedNL()
            valueArguments()
        } else emptyList()
        if (isCurrentTokenExcludingNL(TokenType.Symbol, "{")) {
            throw SemanticException(t.position, "Enum entries with their own body (`$name { … }`) are not supported in BlueK")
        }
        return EnumEntryNode(position = t.position, name = name, arguments = valueArguments)
    }

    /**
     * enumClassBody:
     *     '{'
     *     {NL}
     *     [enumEntries]
     *     [{NL} ';' {NL} classMemberDeclarations]
     *     {NL}
     *     '}'
     *
     * enumEntries:
     *     enumEntry {{NL} ',' {NL} enumEntry} {NL} [',']
     *
     * @return Pair of enum entries and class member declarations
     */
    fun enumClassBody(): Pair<List<EnumEntryNode>, List<ASTNode>> {
        eat(TokenType.Symbol, "{")
        repeatedNL()
        val enumEntries = buildList {
            while (!currentTokenExcludingNL().let {
                    it.`is`(TokenType.Semicolon, ";") || it.`is`(TokenType.Symbol, "}")
                }) {
                var hasComma = false
                add(enumEntry())
                repeatedNL()
                hasComma = false
                if (isCurrentTokenExcludingNL(TokenType.Symbol, ",")) {
                    hasComma = true
                    eat(TokenType.Symbol, ",")
                    repeatedNL()
                }
            }
        }
        repeatedNL()
        // Members after the entries, separated by `;` (RT-78)
        val declarations = if (isCurrentToken(TokenType.Semicolon, ";")) {
            eat(TokenType.Semicolon, ";")
            repeatedNL()
            classMemberDeclarations(isInterface = false)
        } else emptyList()
        repeatedNL()
        eat(TokenType.Symbol, "}")
        declarations.firstOrNull { it is ClassDeclarationNode && it.isCompanion }?.let {
            throw SemanticException(it.position, "A companion object in an enum class is not supported in BlueK")
        }
        return Pair(enumEntries, declarations)
    }

    /**
     * classDeclaration:
     *     [modifiers]
     *     ('class' | (['fun' {NL}] 'interface'))
     *     {NL}
     *     simpleIdentifier
     *     [{NL} typeParameters]
     *     [{NL} primaryConstructor]
     *     [{NL} ':' {NL} delegationSpecifiers]
     *     [{NL} typeConstraints]
     *     [({NL} classBody) | ({NL} enumClassBody)]
     */
    /** [isMember]: declared in a class body, so it is a nested class of that class (RT-91). */
    fun classDeclaration(modifiers: Set<String>, isMember: Boolean = false): ClassDeclarationNode {
        val annotations = modifiers.filter { it.startsWith("@") }.map { it.removePrefix("@") }.toSet()
        if (annotations.any { it != "Ignore" }) throw SemanticException(currentToken.position, "Only @Ignore can annotate a test class")
        // A nested class may be private to its outer class; visibility of other classes is not supported.
        val isPrivate = isMember && "private" in modifiers
        val isInner = "inner" in modifiers
        if (isInner && !isMember) throw SemanticException(currentToken.position, "Modifier 'inner' is only allowed for a class declared in a class body")
        var modifiers = (if (isMember) modifiers - "private" - "inner" else modifiers).toClassModifiers()
        if (!currentToken.`is`(TokenType.Identifier, "class") && !currentToken.`is`(TokenType.Identifier, "interface")) {
            throw ExpectTokenMismatchException("\"class\" or \"interface\"", currentToken.position)
        }
        val t = eat(TokenType.Identifier)
        val isInterface = t.value == "interface"
        // Like Kotlin, a sealed class is abstract; its subclasses are known to `when` (RT-86).
        if (ClassModifier.sealed in modifiers && !isInterface) modifiers = modifiers + ClassModifier.abstract
        repeatedNL()
        val namePosition = currentToken.position
        val simpleName = userDefinedIdentifier()
        val outerClassName = if (isMember) enclosingClasses.last() else null
        val name = outerClassName?.let { "$it.$simpleName" } ?: simpleName
        if (outerClassName != null) foundNestedClasses[name] = NestedClassInfo(isPrivate = isPrivate, isInner = isInner)
        return inClass(name) { classDeclarationAfterName(t, isInterface, modifiers, name, simpleName, outerClassName, isInner, namePosition) }.also { it.annotations = annotations; it.sourceEnd = currentToken.position.index }
    }

    private inline fun <T> inClass(name: String, block: () -> T): T {
        enclosingClasses += name
        try {
            return block()
        } finally {
            enclosingClasses.removeLast()
        }
    }

    private fun classDeclarationAfterName(t: Token, isInterface: Boolean, modifiers: Set<ClassModifier>, name: String, simpleName: String, outerClassName: String?, isInner: Boolean, namePosition: SourcePosition): ClassDeclarationNode {
        var token = currentTokenExcludingNL()
        val typeParameters = if (token.`is`(TokenType.Operator, "<")) {
            repeatedNL()
            typeParameters().also { token = currentTokenExcludingNL() }
        } else emptyList()
        classTypeParameters[name] = typeParameters.map { it.name }
        if (isInner && (isInterface || ClassModifier.enum in modifiers || ClassModifier.data in modifiers)) {
            throw SemanticException(t.position, "Modifier 'inner' is not applicable to ${if (isInterface) "an interface" else if (ClassModifier.enum in modifiers) "an enum class" else "a data class"} in BlueK")
        }
        val declaredPrimaryConstructor = if (
            (token.type == TokenType.Identifier && token.value == "constructor")
            || (token.type == TokenType.Operator && token.value == "(")
        ) {
            repeatedNL()
            primaryConstructor().also { token = currentTokenExcludingNL() }
        } else null
        // An inner class keeps its outer object in a hidden first constructor property `this/<Outer>` (RT-92).
        val primaryConstructor = if (!isInner) declaredPrimaryConstructor else {
            val outer = outerClassName!!
            val outerType = TypeNode(t.position, outer, classTypeParameters[outer].orEmpty().map { TypeNode(t.position, "*", null, false) }.emptyToNull(), false)
            val outerParameter = ClassParameterNode(
                position = t.position,
                isProperty = true,
                isMutable = false,
                modifiers = setOf(PropertyModifier.private),
                parameter = FunctionValueParameterNode(t.position, "this/$outer", outerType, null, emptySet()),
            )
            ClassPrimaryConstructorNode(declaredPrimaryConstructor?.position ?: t.position, listOf(outerParameter) + declaredPrimaryConstructor?.parameters.orEmpty())
        }
        val superInvocations = if (isCurrentTokenExcludingNL(TokenType.Symbol, ":")) {
            repeatedNL()
            eat(TokenType.Symbol, ":")
            repeatedNL()
            delegationSpecifiers()
        } else null
        var declarations: List<ASTNode> = emptyList()
        var enumEntries: List<EnumEntryNode> = emptyList()
        if (isCurrentTokenExcludingNL(TokenType.Symbol, "{")) {
            repeatedNL()
            if (ClassModifier.enum in modifiers) {
                val (enumEntries_, declarations_) = enumClassBody()
                enumEntries = enumEntries_
                declarations = declarations_
            } else {
                declarations = classBody(isInterface = isInterface)
            }
        }
        val secondaryConstructors = declarations.filterIsInstance<ClassSecondaryConstructorNode>()
        if (isInner) {
            secondaryConstructors.firstOrNull()?.let { throw SemanticException(it.position, "Secondary constructors of an inner class are not supported in BlueK. Use default values in the primary constructor.") }
            declarations.firstOrNull { it is ClassDeclarationNode && it.isCompanion }?.let { throw SemanticException(it.position, "Companion object is not allowed in an inner class") }
        }
        // Like Kotlin: two constructors with the same parameter types conflict.
        val signatures = mutableSetOf<String>()
        primaryConstructor?.let { primary -> signatures += primary.parameters.joinToString(", ") { it.parameter.type.descriptiveName() } }
        secondaryConstructors.forEach { constructor ->
            val signature = constructor.valueParameters.joinToString(", ") { it.type.descriptiveName() }
            if (!signatures.add(signature)) throw SemanticException(constructor.position, "Conflicting overloads: constructor $name($signature)")
        }
        secondaryConstructors.forEach { constructor ->
            constructor.siblingConstructors = secondaryConstructors
            val arguments = constructor.delegationArguments
            if (arguments == null) {
                // Like Kotlin: with a primary constructor, every secondary one must delegate to it.
                if (primaryConstructor != null) throw SemanticException(constructor.position, "Primary constructor call expected: add `: this(...)` to the secondary constructor")
            } else {
                constructor.delegationCall = FunctionCallNode(
                    function = VariableReferenceNode(constructor.position, name),
                    arguments = arguments,
                    declaredTypeArguments = typeParameters.map { TypeNode(constructor.position, it.name, null, false) },
                    position = constructor.position,
                )
            }
        }
        val (companionObject, nestedClasses, otherDeclarations) = classMembersOf(name, declarations)
        declarations = otherDeclarations
        if (ClassModifier.data in modifiers) {
            declarations = declarations + dataClassMembers(t.position, name, simpleName, modifiers, typeParameters, primaryConstructor, declarations)
        }
        var supertypes = superInvocations
        if (ClassModifier.enum in modifiers) {
            // Like Kotlin's `Enum`: entries are `Comparable` by their order (RT-84).
            declarations.filterIsInstance<FunctionDeclarationNode>().firstOrNull { it.name == "compareTo" && it.valueParameters.size == 1 }?.let {
                throw SemanticException(it.position, "`compareTo` of an enum class is final: entries compare by their order (`ordinal`)")
            }
            supertypes = superInvocations.orEmpty() + TypeNode(t.position, "Comparable", listOf(TypeNode(t.position, name, null, false)), false)
            declarations = declarations + enumClassMembers(t.position, name)
        }
        return ClassDeclarationNode(
            position = t.position,
            name = name,
            isInterface = isInterface,
            declaredModifiers = modifiers,
            typeParameters = typeParameters,
            primaryConstructor = primaryConstructor,
            superInvocations = supertypes,
            declarations = declarations,
            enumEntries = enumEntries,
            companionObject = companionObject,
            nestedClasses = nestedClasses,
            outerClassName = outerClassName,
            isInner = isInner,
            namePosition = namePosition,
        )
    }

    /**
     * objectDeclaration:
     *     [modifiers] 'object' {NL} simpleIdentifier [{NL} ':' {NL} delegationSpecifiers] [{NL} classBody]
     *
     * companionObject:
     *     [modifiers] 'companion' {NL} 'object' [{NL} simpleIdentifier] [{NL} ':' {NL} delegationSpecifiers] [{NL} classBody]
     *
     * An object is a class without constructor parameters that has exactly one instance (RT-67).
     * A companion object is named `<Class>.Companion` by [classMembersOf].
     */
    fun objectDeclaration(modifiers: Set<String>, companionPosition: SourcePosition? = null, isMember: Boolean = false): ClassDeclarationNode {
        if (modifiers.any { it.startsWith("@") }) throw SemanticException(currentToken.position, "Test annotations require an ordinary class, not an object")
        val isCompanion = companionPosition != null
        repeatedNL()
        val t = eat(TokenType.Identifier, "object")
        modifiers.firstOrNull()?.let {
            throw SemanticException(t.position, "Modifier `$it` cannot be applied to an object in BlueK")
        }
        val name = if (isCompanion) {
            if (currentToken.type == TokenType.Identifier) {
                throw SemanticException(currentToken.position, "Named companion objects are not supported in BlueK. Write `companion object` without a name.")
            }
            "Companion"
        } else {
            repeatedNL()
            userDefinedIdentifier()
        }
        // An object in a class body is nested in that class, like a nested class (RT-91).
        val outerClassName = if (isMember && !isCompanion) enclosingClasses.last() else null
        val qualifiedName = outerClassName?.let { "$it.$name" } ?: name
        if (outerClassName != null) foundNestedClasses[qualifiedName] = NestedClassInfo(isPrivate = false, isInner = false)
        return if (isCompanion) objectDeclarationAfterName(t, name, null, companionPosition) else inClass(qualifiedName) { objectDeclarationAfterName(t, qualifiedName, outerClassName, null) }
    }

    private fun objectDeclarationAfterName(t: Token, name: String, outerClassName: String?, companionPosition: SourcePosition?): ClassDeclarationNode {
        val isCompanion = companionPosition != null
        val superInvocations = if (isCurrentTokenExcludingNL(TokenType.Symbol, ":")) {
            repeatedNL()
            eat(TokenType.Symbol, ":")
            repeatedNL()
            delegationSpecifiers()
        } else null
        val declarations = if (isCurrentTokenExcludingNL(TokenType.Symbol, "{")) {
            repeatedNL()
            classBody(isInterface = false)
        } else emptyList()
        declarations.firstOrNull { it is ClassSecondaryConstructorNode }?.let {
            throw SemanticException(it.position, "Objects cannot have constructors")
        }
        declarations.firstOrNull { it is ClassDeclarationNode && it.isCompanion }?.let {
            throw SemanticException(it.position, "A companion object is only allowed inside a class")
        }
        declarations.firstOrNull { it is ClassDeclarationNode }?.let {
            throw SemanticException(it.position, "Classes nested in an object are not supported in BlueK. Declare `${(it as ClassDeclarationNode).name.substringAfterLast('.')}` in a class or in its own file.")
        }
        return ClassDeclarationNode(
            position = companionPosition ?: t.position,
            name = name,
            isInterface = false,
            declaredModifiers = emptySet(),
            typeParameters = emptyList(),
            primaryConstructor = null,
            superInvocations = superInvocations,
            declarations = declarations,
            isObject = true,
            isCompanion = isCompanion,
            outerClassName = outerClassName,
        )
    }

    /** Separates the companion object and the nested classes (RT-91) from the other members of class [className]. */
    private fun classMembersOf(className: String, declarations: List<ASTNode>): Triple<ClassDeclarationNode?, List<ClassDeclarationNode>, List<ASTNode>> {
        val nested = declarations.filterIsInstance<ClassDeclarationNode>()
        val companions = nested.filter { it.isCompanion }
        if (companions.size > 1) throw SemanticException(companions[1].position, "Only one companion object is allowed per class")
        val companion = companions.firstOrNull()?.let {
            it.copy(name = "$className.Companion", fullQualifiedName = "$className.Companion")
        }
        return Triple(companion, nested.filterNot { it.isCompanion }, declarations.filterNot { it is ClassDeclarationNode })
    }

    /**
     * The members Kotlin generates for a `data class` (RT-64), as Kotlin source parsed into this class:
     * `toString()` (`Punkt(x=1, y=2)`), `equals()`/`hashCode()` over the primary constructor properties,
     * `componentN()` and `copy(...)`. A member the class declares itself is not generated. The source
     * starts on the class's line, so a message about it points there.
     */
    private fun dataClassMembers(
        position: SourcePosition,
        name: String,
        simpleName: String,
        modifiers: Set<ClassModifier>,
        typeParameters: List<TypeParameterNode>,
        primaryConstructor: ClassPrimaryConstructorNode?,
        declarations: List<ASTNode>,
    ): List<ASTNode> {
        modifiers.firstOrNull { it != ClassModifier.data }?.let {
            throw SemanticException(position, "Modifier 'data' is incompatible with '${it.name}'")
        }
        val parameters = primaryConstructor?.parameters.orEmpty()
        if (parameters.isEmpty()) throw SemanticException(position, "Data class must have at least one primary constructor parameter")
        if (parameters.any { !it.isProperty }) {
            throw SemanticException(position, "Data class primary constructor must only have property (val / var) parameters")
        }
        val properties = parameters.map { it.parameter.name to it.parameter.declaredType!!.descriptiveName() }
        val declared = declarations.filterIsInstance<FunctionDeclarationNode>().map { it.name to it.valueParameters.size }.toSet()
        fun missing(function: String, parameterCount: Int) = (function to parameterCount) !in declared
        val classType = name + if (typeParameters.isEmpty()) "" else typeParameters.joinToString(", ", "<", ">") { it.name }
        val anyType = name + if (typeParameters.isEmpty()) "" else typeParameters.joinToString(", ", "<", ">") { "*" }
        val source = buildString {
            append("{")
            append("\n".repeat(position.lineNum - 1))
            append("\n")
            if (missing("toString", 0)) {
                // Like Kotlin, a nested data class shows its simple name (RT-91).
                append("override fun toString(): String = \"$simpleName(")
                append(properties.joinToString(", ") { (property, _) -> "$property=\${$property}" })
                append(")\"\n")
            }
            if (missing("equals", 1)) {
                append("override fun equals(other: Any?): Boolean {\nif (this === other) return true\nif (other !is $anyType) return false\nreturn ")
                append(properties.joinToString(" && ") { (property, _) -> "$property == other.$property" })
                append("\n}\n")
            }
            if (missing("hashCode", 0)) {
                append("override fun hashCode(): Int {\nvar result = ${properties.first().first}.hashCode()\n")
                properties.drop(1).forEach { (property, _) -> append("result = 31 * result + $property.hashCode()\n") }
                append("return result\n}\n")
            }
            properties.forEachIndexed { index, (property, type) ->
                if (missing("component${index + 1}", 0)) append("fun component${index + 1}(): $type = $property\n")
            }
            if (missing("copy", properties.size)) {
                append("fun copy(")
                append(properties.joinToString(", ") { (property, type) -> "$property: $type = this.$property" })
                append("): $classType = $name(${properties.joinToString(", ") { it.first }})\n")
            }
            append("}")
        }
        return Parser(Lexer(position.filename, source), nestedClasses).classBody(isInterface = false)
            .onEach { (it as? FunctionDeclarationNode)?.isGenerated = true }
    }

    /** `compareTo` of an enum class by `ordinal`, like Kotlin's final `Enum.compareTo` (RT-84). */
    private fun enumClassMembers(position: SourcePosition, name: String): List<ASTNode> {
        val source = "{" + "\n".repeat(position.lineNum) +
            "override operator fun compareTo(other: $name): Int = this.ordinal.compareTo(other.ordinal)\n}"
        return Parser(Lexer(position.filename, source), nestedClasses).classBody(isInterface = false)
            .onEach { (it as? FunctionDeclarationNode)?.isGenerated = true }
    }

    /**
     * declaration:
     *     classDeclaration
     *     | objectDeclaration
     *     | functionDeclaration
     *     | propertyDeclaration
     *     | typeAlias
     */
    fun declaration(isInterface: Boolean, isMember: Boolean = false): ASTNode {
        val sourceStart = currentToken.position.index
        if (currentToken.type != TokenType.Identifier && !isCurrentToken(TokenType.Symbol, "@")) {
//            throw ParseException("Expected an identifier but missing")
            throw UnexpectedTokenException(currentToken)
        }
        var modifiers: Set<String>? = null
        while (true) {
            when (currentToken.value as String) {
                "val", "var" -> return propertyDeclaration(modifiers ?: emptySet()).also { it.sourceStart = sourceStart }
                // An interface function may have a default body (RT-79).
                "fun" -> return functionDeclaration(modifiers ?: emptySet(), isBodyOptional = isInterface).also { it.sourceStart = sourceStart }
                "class", "interface" -> return classDeclaration(modifiers ?: emptySet(), isMember = isMember)
                "object" -> return objectDeclaration(modifiers ?: emptySet(), isMember = isMember)
                "constructor" -> throw UnsupportedOperationException(
                    "Secondary constructors are not supported by this Kotlite build."
                )
                in ACCEPTED_MODIFIERS, "data", "inner", "@" -> {
                    if (modifiers == null && (currentToken.value != "data" || isDataClassModifier()) && (currentToken.value != "inner" || isInnerClassModifier())) {
                        modifiers = modifiers()
                    } else {
                        throw UnexpectedTokenException(currentToken)
                    }
                }
                else -> throw UnexpectedTokenException(currentToken)
            }
        }
        throw UnexpectedTokenException(currentToken)
    }

    /**
     * assignment:
     *     ((directlyAssignableExpression '=') | (assignableExpression assignmentAndOperator)) {NL} expression
     *
     * assignmentAndOperator
     * (used by assignment)
     *   : '+='
     *   | '-='
     *   | '*='
     *   | '/='
     *   | '%='
     *   ;
     *
     */
    fun assignment(): ASTNode {
//        val name = userDefinedIdentifier()
        val subject = assignableExpression()
        val operator = eat(TokenType.Symbol).also {
            if (it.value !in setOf("=", "+=", "-=", "*=", "/=", "%=")) {
                throw UnexpectedTokenException(it)
            }
        }.value as String
        repeatedNL()
        requireOperand()
        val expr = expression()
        return AssignmentNode(subject = subject, operator = operator, value = expr)
    }

    /**
     * whileStatement:
     *     'while'
     *     {NL}
     *     '('
     *     expression
     *     ')'
     *     {NL}
     *     (controlStructureBody | ';')
     */
    fun whileStatement(): WhileNode {
        val t = eat(TokenType.Identifier, "while")
        repeatedNL()
        eat(TokenType.Operator, "(")
        repeatedNL()
        val condition = expression()
        repeatedNL()
        eat(TokenType.Operator, ")")
        repeatedNL()
        val loopBody = if (isCurrentToken(TokenType.Semicolon, ";")) {
            eat(TokenType.Semicolon, ";")
            null
        } else {
            controlStructureBody(ScopeType.While)
        }
        return WhileNode(position = t.position, condition = condition, body = loopBody)
    }

    /**
     * doWhileStatement:
     *     'do'
     *     {NL}
     *     [controlStructureBody]
     *     {NL}
     *     'while'
     *     {NL}
     *     '('
     *     expression
     *     ')'
     */
    fun doWhileStatement(): DoWhileNode {
        val t = eat(TokenType.Identifier, "do")
        repeatedNL()
        val body = controlStructureBody(ScopeType.DoWhile)
        repeatedNL()
        eat(TokenType.Identifier, "while")
        repeatedNL()
        eat(TokenType.Operator, "(")
        val condition = expression()
        eat(TokenType.Operator, ")")
        return DoWhileNode(position = t.position, condition = condition, body = body)
    }

    /**
     * forStatement:
     *     'for'
     *     {NL}
     *     '('
     *     {annotation}
     *     (variableDeclaration | multiVariableDeclaration)
     *     'in'
     *     expression
     *     ')'
     *     {NL}
     *     [controlStructureBody]
     */
    fun forStatement(): ForNode {
        val t = eat(TokenType.Identifier, "for")
        repeatedNL()
        eat(TokenType.Operator, "(")
        val varToken = currentToken
        // `for ((a, b) in pairs)`: a hidden loop variable, destructured at the start of the body (RT-65).
        val components = if (isCurrentToken(TokenType.Operator, "(")) destructuringComponents() else null
        val (varName, varType) = if (components != null) destructuringName(varToken.position) to null else variableDeclaration()
        eat(TokenType.Identifier, "in")
        val expr = expression()
        eat(TokenType.Operator, ")")
        repeatedNL()
        val loopBody = controlStructureBody(ScopeType.For) // intended to be mandatory. no point to allow infinite loops
        return ForNode(
            position = t.position,
            variables = listOf(ValueParameterDeclarationNode(varToken.position, varName, varType)),
            subject = expr,
            body = if (components == null) loopBody else loopBody.copy(
                statements = componentDeclarations(varToken.position, varName, components, isMutable = false) + loopBody.statements,
                format = FunctionBodyFormat.Block,
            ),
        )
    }

    /**
     * loopStatement:
     *     forStatement
     *     | whileStatement
     *     | doWhileStatement
     */
    fun loopStatement(): ASTNode {
        if (currentToken.type != TokenType.Identifier) throw UnexpectedTokenException(currentToken)
        return when (currentToken.value) {
            "for" -> forStatement()
            "while" -> whileStatement()
            "do" -> doWhileStatement()
            else -> TODO()
        }
    }

    /**
     * `val (a, _, c: Int) = expression` (RT-65): a hidden property holding the value, then
     * `val a = <hidden>.component1()` for each named component. Also `var`.
     */
    private fun destructuringDeclaration(): DestructuringDeclarationNode {
        val t = currentToken
        val isMutable = eat(TokenType.Identifier).value == "var"
        repeatedNL()
        val components = destructuringComponents()
        repeatedNL()
        eat(TokenType.Symbol, "=")
        repeatedNL()
        requireOperand()
        val value = expression()
        val hidden = destructuringName(t.position)
        return DestructuringDeclarationNode(
            position = t.position,
            statements = listOf(
                PropertyDeclarationNode(
                    position = t.position, name = hidden, declaredModifiers = emptySet(), typeParameters = emptyList(),
                    receiver = null, declaredType = null, isMutable = false, initialValue = value,
                )
            ) + componentDeclarations(t.position, hidden, components, isMutable),
        )
    }

    /** `(a, _, c: Int)`; `_` skips a component and yields null. */
    private fun destructuringComponents(): List<Pair<String, TypeNode?>?> {
        eat(TokenType.Operator, "(")
        repeatedNL()
        val components = mutableListOf<Pair<String, TypeNode?>?>()
        while (true) {
            components += variableDeclaration().takeIf { it.first != "_" }
            repeatedNL()
            if (!isCurrentToken(TokenType.Symbol, ",")) break
            eat(TokenType.Symbol, ",")
            repeatedNL()
        }
        eat(TokenType.Operator, ")")
        return components
    }

    /** No Kotlin name contains `<`, and the position keeps it unique within a session. */
    private fun destructuringName(position: SourcePosition) = "<destructuring ${position.lineNum}:${position.col}>"

    private fun componentDeclarations(
        position: SourcePosition,
        source: String,
        components: List<Pair<String, TypeNode?>?>,
        isMutable: Boolean,
    ): List<PropertyDeclarationNode> = components.mapIndexedNotNull { index, component ->
        component?.let { (name, type) ->
            PropertyDeclarationNode(
                position = position, name = name, declaredModifiers = emptySet(), typeParameters = emptyList(),
                receiver = null, declaredType = type, isMutable = isMutable,
                initialValue = FunctionCallNode(
                    function = NavigationNode(position, VariableReferenceNode(position, source), ".", ClassMemberReferenceNode(position, "component${index + 1}")).apply { isDestructuringComponent = true },
                    arguments = emptyList(),
                    declaredTypeArguments = emptyList(),
                    position = position,
                ),
            )
        }
    }

    /** Nested classes (RT-91) are declared at the top level, after their outer class, by their qualified names. */
    private fun ASTNode.flattened(): List<ASTNode> = when (this) {
        is DestructuringDeclarationNode -> statements
        is ClassDeclarationNode -> listOf(this) + nestedClasses.flatMap { it.flattened() }
        else -> listOf(this)
    }

    /**
     * statement:
     *     {label | annotation} (declaration | assignment | loopStatement | expression)
     */
    fun statement(): ASTNode { // TODO complete
        if (isCurrentToken(TokenType.Symbol, "@")) return declaration(isInterface = false)
        // `outer@ for (...)`: a labeled loop (RT-85)
        if (currentToken.type == TokenType.Identifier && peekNextToken().`is`(TokenType.Symbol, "@")
            && areTokensConsecutive(currentToken, peekNextToken())
        ) {
            val start = tokenIndex
            val label = eat(TokenType.Identifier).value as String
            eat(TokenType.Symbol, "@")
            repeatedNL()
            if (currentToken.type == TokenType.Identifier && currentToken.value in setOf("for", "while", "do")) {
                return when (val loop = loopStatement()) {
                    is ForNode -> loop.also { it.label = label }
                    is WhileNode -> loop.also { it.label = label }
                    is DoWhileNode -> loop.also { it.label = label }
                    else -> loop
                }
            }
            resetTokenToIndex(start)
        }
        if (currentToken.type == TokenType.Identifier) {
            when (currentToken.value) {
                "interface" -> return declaration(isInterface = true)
                "val", "var" -> return if (peekNextToken().let { it.type == TokenType.Operator && it.value == "(" }) {
                    destructuringDeclaration()
                } else {
                    declaration(isInterface = false)
                }
                "fun", "class", in ACCEPTED_MODIFIERS -> return declaration(isInterface = false)
                "data" -> if (isDataClassModifier()) return declaration(isInterface = false)
                "inner" -> if (isInnerClassModifier()) return declaration(isInterface = false)
                "object" -> if (peekNextToken().type == TokenType.Identifier) return declaration(isInterface = false)
                "for", "while", "do" -> return loopStatement()
            }
        }
        val tokenPos = tokenIndex
        return try {
            assignment()
        } catch (error: ParseException) {
            // A missing operand after a recognized assignment/prefix operator
            // cannot be repaired by retrying the same input as an expression.
            if (error is UnexpectedTokenException && error.missingOperand) throw error
            resetTokenToIndex(tokenPos)
            expression()
        }
    }

    /**
     * statements:
     *     [statement {semis statement}] [semis]
     *
     */
    fun statements(): List<ASTNode> {
        val result = mutableListOf<ASTNode>()
        var isLastTokenSemi = false
        while (!isCurrentToken(type = TokenType.Symbol, value = "}")) {
            if (currentToken.type == TokenType.EOF)
                throw ExpectTokenMismatchException("Symbol `}`", currentToken.position, missingToken = true)
            if (result.isNotEmpty()) {
                if (!isLastTokenSemi) {
                    throw UnexpectedTokenException(currentToken)
                }
            }
            result += statement().flattened()
            isLastTokenSemi = false
            while (currentToken.type in setOf(TokenType.Semicolon, TokenType.NewLine)) {
                semis()
                isLastTokenSemi = true
            }
        }
        return result
    }

    /**
     * script:
     *     [shebangLine]
     *     {NL}
     *     {fileAnnotation}
     *     packageHeader
     *     importList
     *     {statement semi}
     *     EOF
     */
    fun script(): ScriptNode { // TODO complete
        val nodes = mutableListOf<ASTNode>()
        val t = currentToken
//        do {
//            val curr = statement()
//            if (curr != null) {
//                nodes += curr
//                semi()
//            }
//        } while (curr != null)
        while (isSemi()) {
            semis()
        }
        val imports = mutableListOf<ImportDirective>()
        val sourceRanges = mutableListOf<IntRange>()
        while (currentToken.type != TokenType.EOF) {
            // Project files are combined into one script, so imports may occur
            // before any top-level declaration.
            if (isCurrentToken(TokenType.Identifier, "import") && peekNextToken().type == TokenType.Identifier) {
                val directive = importDirective()
                imports += directive
                if (directive.path == "kotlin.test.*") {
                    for (name in listOf("Test", "BeforeTest", "AfterTest", "Ignore")) annotationImports[name] = "kotlin.test.$name"
                } else annotationImports[directive.alias ?: directive.path.substringAfterLast('.')] = directive.path
            } else {
                val start = currentToken.position.index
                nodes += statement().flattened()
                sourceRanges += start until currentToken.position.index
            }
            if (currentToken.type in setOf(TokenType.Semicolon, TokenType.NewLine)) {
                semi()
            }
        }
        eat(TokenType.EOF)
        // Simple names of nested classes may occur before their declaration: parse again knowing them all.
        if (nestedClasses == null && foundNestedClasses.isNotEmpty()) {
            return Parser(Lexer(lexer.filename, lexer.code, lexer.isParseComment), foundNestedClasses.toMap()).script()
        }
        return ScriptNode(position = t.position, nodes = nodes, imports = imports).also { it.sourceRanges = sourceRanges }
    }

    private fun importDirective(): ImportDirective {
        val position = eat(TokenType.Identifier, "import").position
        val path = StringBuilder(eat(TokenType.Identifier).value as String)
        while (isCurrentToken(TokenType.Operator, ".")) {
            eat(TokenType.Operator, ".")
            path.append('.')
            path.append(if (isCurrentToken(TokenType.Operator, "*")) eat(TokenType.Operator, "*").value as String else eat(TokenType.Identifier).value as String)
        }
        val alias = if (isCurrentToken(TokenType.Identifier, "as")) {
            eat(TokenType.Identifier, "as")
            eat(TokenType.Identifier).value as String
        } else null
        return ImportDirective(position, path.toString(), alias)
    }

    /**
     * @return list of FunctionDeclarationNode and PropertyDeclarationNode
     */
    fun libHeaderFile(): List<ASTNode> {
        val result = mutableListOf<ASTNode>()
        var modifiers: Set<String>? = null
        while (currentTokenExcludingNL().type != TokenType.EOF) {
            repeatedNL()
            if (isCurrentToken(TokenType.Identifier, "val") || isCurrentToken(TokenType.Identifier, "var")) {
                result += propertyDeclaration(modifiers ?: emptySet(), isProcessBody = false)
                modifiers = null
            } else if (isCurrentToken(TokenType.Identifier, "fun")) {
                result += functionDeclaration(modifiers ?: emptySet(), isProcessBody = false)
                modifiers = null
            } else if (currentToken.type == TokenType.Identifier && currentToken.value in ACCEPTED_MODIFIERS) {
                modifiers = modifiers()
            }
        }
        eat(TokenType.EOF)
        return result
    }


}

private fun Token.`is`(type: TokenType, value: Any) = this.type == type && this.value == value

private fun areTokensConsecutive(vararg tokens: Token): Boolean {
    val first = tokens.first()
    var expectedCol = first.position.col + (first.value as String).length
    var i = 1
    while (i < tokens.size) {
        if (tokens[i].position.lineNum != first.position.lineNum || tokens[i].position.col != expectedCol) {
            return false
        }
        expectedCol += (tokens[i].value as String).length
        ++i
    }
    return true
}
