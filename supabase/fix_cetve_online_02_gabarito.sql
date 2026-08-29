-- Corrige gabarito do Simulado CETVE Online 02 (4 respostas alteradas: 1→D, 8→B, 14→D, 21→B)
-- Executar no SQL Editor do Supabase se as questões já estiverem no banco.

UPDATE public.questions SET correct_option = 'D'
WHERE prompt ILIKE 'Qual o tipo de Ambulância de Suporte Avançado%';

UPDATE public.questions SET correct_option = 'B'
WHERE prompt ILIKE 'Qual o tipo de ambulância de Suporte Básico%';

UPDATE public.questions SET correct_option = 'D'
WHERE prompt ILIKE 'Qual é o sentido de nosso corpo que deixa%';

UPDATE public.questions SET correct_option = 'B'
WHERE prompt ILIKE 'Em caso de acidente de trânsito, após sinalizar o local, e no caso de a vítima estar desacordada%';

-- Garante gabarito das demais (idempotente)
UPDATE public.questions SET correct_option = 'A' WHERE prompt ILIKE 'Para qual das infrações abaixo se aplica a suspensão%';
UPDATE public.questions SET correct_option = 'D' WHERE prompt ILIKE 'A sinalização vertical (as placas) tem classificação%';
UPDATE public.questions SET correct_option = 'A' WHERE prompt ILIKE 'Quem conduz máquinas agrícolas%';
UPDATE public.questions SET correct_option = 'A' WHERE prompt ILIKE 'Qual foi a grande e significativa alteração na concepção%';
UPDATE public.questions SET correct_option = 'C' WHERE prompt ILIKE 'Como é composto o Sistema Nacional de Trânsito%';
UPDATE public.questions SET correct_option = 'B' WHERE prompt ILIKE 'O que se compreende por retenção do veículo%';
UPDATE public.questions SET correct_option = 'B' WHERE prompt ILIKE 'Quanto tempo tem a validade o curso de capacitação%';
UPDATE public.questions SET correct_option = 'C' WHERE prompt ILIKE 'A seguinte afirmativa se refere ao deslocamento dos pedestres%';
UPDATE public.questions SET correct_option = 'D' WHERE prompt ILIKE 'Quais das atitudes a seguir podem ajudar a ver e ser visto%';
UPDATE public.questions SET correct_option = 'C' WHERE prompt ILIKE 'Observe os itens a seguir e depois, marque quais estão corretos%';
UPDATE public.questions SET correct_option = 'A' WHERE prompt ILIKE 'O que significa ao pedestre atravessar uma via%';
UPDATE public.questions SET correct_option = 'D' WHERE prompt ILIKE 'Acidentes ocorridos no trânsito são definidos%';
UPDATE public.questions SET correct_option = 'A' WHERE prompt ILIKE 'O fator físico que compromete a atenção%';
UPDATE public.questions SET correct_option = 'B' WHERE prompt ILIKE 'Na manobra de ultrapassagem, o que deve ser feito%';
UPDATE public.questions SET correct_option = 'C' WHERE prompt ILIKE 'Diante de um acidente de múltiplas vítimas%';
UPDATE public.questions SET correct_option = 'C' WHERE prompt ILIKE 'Se você se deparar com uma vítima que tenha um membro amputado%';
UPDATE public.questions SET correct_option = 'B' WHERE prompt ILIKE 'Em caso de parada cardiorrespiratória%';
UPDATE public.questions SET correct_option = 'A' WHERE prompt ILIKE 'O que representa a convivência em sociedade%';
UPDATE public.questions SET correct_option = 'D' WHERE prompt ILIKE 'Os agentes de trânsito em nível municipal%';
UPDATE public.questions SET correct_option = 'B' WHERE prompt ILIKE 'Quem pode, normalmente, acompanhar pessoas%';
UPDATE public.questions SET correct_option = 'D' WHERE prompt ILIKE 'Se um adulto, acompanhante de uma criança na ambulância%';
UPDATE public.questions SET correct_option = 'B' WHERE prompt ILIKE 'Além de sua responsabilidade no trânsito em relação ao seu veículo%';
UPDATE public.questions SET correct_option = 'A' WHERE prompt ILIKE 'Realizar as rotinas de trabalho, entre elas as suas de condutor%';
UPDATE public.questions SET correct_option = 'A' WHERE prompt ILIKE 'O que se pode entender por relacionamento interpessoal%';
UPDATE public.questions SET correct_option = 'C' WHERE prompt ILIKE 'Como deve ser visto o agente de trânsito%';
UPDATE public.questions SET correct_option = 'D' WHERE prompt ILIKE 'Cada mensagem possui um meio para que seja transmitida%';
